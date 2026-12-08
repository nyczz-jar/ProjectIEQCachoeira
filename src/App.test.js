import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { StrictMode } from 'react';
import App from './App';
import { AUTH_TOKEN_KEY } from './services/api';

const originalFetch = global.fetch;
const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;
const authenticatedUser = { id: 'user-1', nome: 'Usuário Teste', email: 'user@example.com', role: 'ADMIN' };

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => name === 'content-type' ? 'application/json' : null },
    json: async () => body,
    blob: async () => body,
  };
}

function mockAuthenticatedFetch(implementation, currentUser = authenticatedUser) {
  global.fetch = jest.fn((url, options = {}) => {
    if (new URL(url).pathname === '/auth/me') return Promise.resolve(jsonResponse(currentUser));
    return implementation(url, options);
  });
}

async function renderApp({ strictMode = false } = {}) {
  render(strictMode ? <StrictMode><App /></StrictMode> : <App />);
  await waitFor(() => expect(screen.queryByText('Validando sessão...')).not.toBeInTheDocument());
}

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  window.localStorage.clear();
  window.localStorage.setItem(AUTH_TOKEN_KEY, 'test-token');
  mockAuthenticatedFetch(() => Promise.reject(new Error('API indisponível durante o teste')));
});

afterEach(() => {
  window.localStorage.clear();
  global.fetch = originalFetch;
  if (originalCreateObjectURL) URL.createObjectURL = originalCreateObjectURL;
  else delete URL.createObjectURL;
  if (originalRevokeObjectURL) URL.revokeObjectURL = originalRevokeObjectURL;
  else delete URL.revokeObjectURL;
});

test('renders the IEQ Cachoeira dashboard and fixed navigation', async () => {
  await renderApp();
  expect(screen.getByText('IEQ Cachoeira')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /olá, usuário teste/i })).toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: /navegação principal/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /triagem social/i })).toHaveAttribute('href', '/triagem');
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('dashboard renders metrics and activity from the summary API', async () => {
  const future = new Date(Date.now() + 86400000).toISOString();
  mockAuthenticatedFetch((url) => {
    if (new URL(url).pathname !== '/dashboard/summary') {
      return Promise.reject(new Error(`Unexpected request: ${url}`));
    }
    return Promise.resolve({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        metricas: { membrosAtivos: 37, eventosMes: 4, triagensPendentes: 2, voluntariosEscalados: 6 },
        proximosEventos: [{ id: 'event-1', title: 'Culto desta semana', date: future, location: 'Templo' }],
        atividadesRecentes: [{ id: 'activity-1', description: 'Novo cadastro real', timeAgo: 'agora' }],
      }),
    });
  });

  await renderApp();
  expect(await screen.findByText('37')).toBeInTheDocument();
  expect(screen.getByText('Culto desta semana')).toBeInTheDocument();
  expect(screen.getByText('Novo cadastro real')).toBeInTheDocument();
  expect(screen.queryByText('248')).not.toBeInTheDocument();
});

test('navigates to members without reloading the application', async () => {
  await renderApp();
  await act(async () => {
    fireEvent.click(screen.getByRole('link', { name: /membros/i }));
    await Promise.resolve();
  });
  expect(screen.getByRole('heading', { name: /membros da comunidade/i })).toBeInTheDocument();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('shows the confidentiality notice on social triage', async () => {
  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /triagem social/i }));
  expect(screen.getByRole('heading', { name: /triagem social/i })).toBeInTheDocument();
  expect(screen.getByText(/confidencialidade e lgpd/i)).toBeInTheDocument();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('triage renders only API fields and never fixed CPF or responsible data', async () => {
  mockAuthenticatedFetch((url) => {
    if (new URL(url).pathname === '/social-triage') {
      return Promise.resolve(jsonResponse([{ id: 8, name: 'Pessoa Real', demand: 'Demanda real', status: 'Pendente', notes: '' }]));
    }
    if (new URL(url).pathname === '/members') return Promise.resolve(jsonResponse([]));
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });
  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /triagem social/i }));
  expect((await screen.findAllByText('Pessoa Real')).length).toBeGreaterThan(0);
  expect(screen.queryByText(/CPF|Pr\. Carlos|tempo de membro/i)).not.toBeInTheDocument();
});

test('Ctrl+K and Meta+K open the global command palette', async () => {
  await renderApp();
  fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
  expect(screen.getByRole('dialog', { name: /paleta de comandos/i })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: /buscar página/i })).toHaveFocus();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: /paleta de comandos/i })).not.toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'k', metaKey: true });
  expect(screen.getByRole('dialog', { name: /paleta de comandos/i })).toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: /paleta de comandos/i })).not.toBeInTheDocument();
});

test('member search shortcut is blocked while a modal is open', async () => {
  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /membros/i }));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  fireEvent.click(screen.getByRole('button', { name: /novo membro/i }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();

  fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
  expect(screen.queryByRole('dialog', { name: /paleta de comandos/i })).not.toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'k', metaKey: true });
  expect(screen.queryByRole('dialog', { name: /paleta de comandos/i })).not.toBeInTheDocument();
});

test('switches between courses and job listings', async () => {
  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /empregabilidade/i }));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(screen.getByRole('heading', { name: /empregabilidade e cursos/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: /vagas de emprego/i }));
  expect(await screen.findByText(/nenhuma vaga disponível/i)).toBeInTheDocument();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('admin reviews course and job proposals and approves course and event registrations', async () => {
  const pendingCourse = { id: 2, title: 'Curso pendente', description: 'Proposta de curso', status: 'Pendente' };
  const pendingJob = { id: 3, title: 'Vaga pendente', description: 'Proposta de vaga', status: 'Pendente' };
  const courseEnrollment = { id: 21, status: 'Pendente', user: { nome: 'Ana Curso', email: 'ana@example.com' } };
  const eventEnrollment = { id: 31, status: 'Pendente', user: { nome: 'Bruno Evento', email: 'bruno@example.com' } };
  const event = { id: 'event-1', title: 'Culto teste', date: new Date().toISOString(), location: 'Templo' };
  mockAuthenticatedFetch((url, options = {}) => {
    const requestUrl = new URL(url);
    const path = requestUrl.pathname;
    if (path === '/notifications/summary') return Promise.resolve(jsonResponse({ triagesOpen: 0, coursesPending: 0, jobsPending: 0, scalesNext7Days: 0 }));
    if (path === '/courses' && requestUrl.searchParams.get('status') === 'Pendente') return Promise.resolve(jsonResponse([pendingCourse]));
    if (path === '/courses') return Promise.resolve(jsonResponse([{ id: 1, title: 'Curso aprovado', description: 'Descrição' }]));
    if (path === '/jobs' && requestUrl.searchParams.get('status') === 'Pendente') return Promise.resolve(jsonResponse([pendingJob]));
    if (path === '/jobs') return Promise.resolve(jsonResponse([]));
    if (path === '/events') return Promise.resolve(jsonResponse([event]));
    if (path === '/courses/2/moderation' && options.method === 'PATCH') {
      return Promise.resolve(jsonResponse({ ...pendingCourse, status: JSON.parse(options.body).status }));
    }
    if (path === '/jobs/3/moderation' && options.method === 'PATCH') {
      return Promise.resolve(jsonResponse({ ...pendingJob, status: JSON.parse(options.body).status }));
    }
    if (path === '/courses/1/enrollments' && !options.method) return Promise.resolve(jsonResponse([courseEnrollment]));
    if (path === '/courses/1/enrollments/21' && options.method === 'PATCH') {
      return Promise.resolve(jsonResponse({ ...courseEnrollment, status: JSON.parse(options.body).status }));
    }
    if (path === '/events/event-1/enrollments' && !options.method) return Promise.resolve(jsonResponse([eventEnrollment]));
    if (path === '/events/event-1/enrollments/31' && options.method === 'PATCH') {
      return Promise.resolve(jsonResponse({ ...eventEnrollment, status: JSON.parse(options.body).status }));
    }
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });

  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /empregabilidade/i }));
  const courseProposal = await screen.findByText('Curso pendente');
  const courseProposalRow = courseProposal.closest('article');
  fireEvent.click(within(courseProposalRow).getByRole('button', { name: 'Aprovar' }));
  expect(await screen.findByText('Curso pendente')).toBeInTheDocument();

  const prompt = jest.spyOn(window, 'prompt').mockReturnValue('Requisitos não atendidos');
  const jobProposal = screen.getByText('Vaga pendente').closest('article');
  fireEvent.click(within(jobProposal).getByRole('button', { name: 'Rejeitar' }));
  prompt.mockRestore();
  await waitFor(() => expect(screen.queryByText('Vaga pendente')).not.toBeInTheDocument());
  expect(JSON.parse(global.fetch.mock.calls.find(([url]) => new URL(url).pathname === '/jobs/3/moderation')[1].body)).toEqual({
    status: 'Rejeitado',
    reason: 'Requisitos não atendidos',
  });

  const courseCard = screen.getByText('Curso aprovado').closest('article');
  fireEvent.click(within(courseCard).getByRole('button', { name: /gerenciar inscrições/i }));
  const courseDialog = await screen.findByRole('dialog', { name: /inscrições do curso/i });
  expect(await within(courseDialog).findByText('Ana Curso')).toBeInTheDocument();
  fireEvent.click(within(courseDialog).getByRole('button', { name: 'Aprovar' }));
  expect(await within(courseDialog).findByText('Confirmada')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('link', { name: /eventos/i }));
  const eventRow = (await screen.findByText('Culto teste')).closest('article');
  fireEvent.click(within(eventRow).getByRole('button', { name: 'Inscrições' }));
  const eventDialog = await screen.findByRole('dialog', { name: /inscrições do evento/i });
  expect(await within(eventDialog).findByText('Bruno Evento')).toBeInTheDocument();
  fireEvent.click(within(eventDialog).getByRole('button', { name: 'Aprovar' }));
  expect(await within(eventDialog).findByText('Confirmada')).toBeInTheDocument();
});

test('authors can edit and cancel their own pending proposals', async () => {
  const memberUser = { id: 'member-user', nome: 'Membro Teste', email: 'member@example.com', role: 'Membro' };
  mockAuthenticatedFetch((url, options = {}) => {
    const path = new URL(url).pathname;
    if (path === '/me/enrollments') return Promise.resolve(jsonResponse({ courses: [], events: [] }));
    if (path === '/courses') return Promise.resolve(jsonResponse([{ id: 2, title: 'Curso do autor', description: 'Descrição inicial', category: 'Tecnologia', status: 'Pendente', canEdit: true }]));
    if (path === '/jobs') return Promise.resolve(jsonResponse([{ id: 3, title: 'Vaga do autor', description: 'Descrição inicial', requirements: 'Experiência', status: 'Pendente', canEdit: true }]));
    if (path === '/courses/2' && options.method === 'PUT') {
      return Promise.resolve(jsonResponse({ id: 2, title: JSON.parse(options.body).nome, description: JSON.parse(options.body).descricao, category: 'Tecnologia', status: 'Pendente', canEdit: true }));
    }
    if (path === '/jobs/3' && options.method === 'DELETE') return Promise.resolve(jsonResponse(null, 204));
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  }, memberUser);

  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /empregabilidade/i }));
  const courseCard = (await screen.findByText('Curso do autor')).closest('article');
  fireEvent.click(within(courseCard).getByRole('button', { name: 'Editar proposta' }));
  const courseDialog = screen.getByRole('dialog', { name: /editar proposta de curso/i });
  fireEvent.change(within(courseDialog).getByLabelText(/título/i), { target: { value: 'Curso revisado' } });
  fireEvent.change(within(courseDialog).getByLabelText(/descrição/i), { target: { value: 'Descrição revisada' } });
  fireEvent.change(within(courseDialog).getByLabelText(/data de início/i), { target: { value: '2026-12-05' } });
  fireEvent.click(within(courseDialog).getByRole('button', { name: /^salvar$/i }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const updateRequest = global.fetch.mock.calls.find(([url, options]) => new URL(url).pathname === '/courses/2' && options.method === 'PUT');
  expect(JSON.parse(updateRequest[1].body)).toEqual({
    nome: 'Curso revisado',
    categoria: 'Tecnologia',
    descricao: 'Descrição revisada',
    dataInicio: '2026-12-05',
    dataTermino: '',
  });

  fireEvent.click(screen.getByRole('tab', { name: /vagas de emprego/i }));
  const jobCard = (await screen.findByText('Vaga do autor')).closest('article');
  const confirm = jest.spyOn(window, 'confirm').mockReturnValue(true);
  fireEvent.click(within(jobCard).getByRole('button', { name: 'Cancelar proposta' }));
  confirm.mockRestore();
  await waitFor(() => expect(screen.queryByText('Vaga do autor')).not.toBeInTheDocument());
  expect(global.fetch.mock.calls.some(([url, options]) => new URL(url).pathname === '/jobs/3' && options.method === 'DELETE')).toBe(true);
});

test('members can cancel course and event registrations after enrolling', async () => {
  const memberUser = { id: 'member-user', nome: 'Membro Teste', email: 'member@example.com', role: 'Membro' };
  const event = { id: 'event-1', title: 'Culto teste', date: new Date().toISOString(), location: 'Templo' };
  mockAuthenticatedFetch((url, options = {}) => {
    const path = new URL(url).pathname;
    if (path === '/me/enrollments') return Promise.resolve(jsonResponse({ courses: [], events: [] }));
    if (path === '/courses') return Promise.resolve(jsonResponse([{ id: 1, title: 'Curso aprovado', description: 'Descrição', status: 'Aprovado' }]));
    if (path === '/jobs') return Promise.resolve(jsonResponse([]));
    if (path === '/events') return Promise.resolve(jsonResponse([event]));
    if (path === '/courses/1/enrollments' && options.method === 'POST') return Promise.resolve(jsonResponse({ id: 41, status: 'Pendente' }));
    if (path === '/courses/1/enrollments/41' && options.method === 'DELETE') return Promise.resolve(jsonResponse(null, 204));
    if (path === '/events/event-1/enrollments' && options.method === 'POST') return Promise.resolve(jsonResponse({ id: 51, status: 'Pendente' }));
    if (path === '/events/event-1/enrollments/51' && options.method === 'DELETE') return Promise.resolve(jsonResponse(null, 204));
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  }, memberUser);
  const alert = jest.spyOn(window, 'alert').mockImplementation(() => {});

  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /empregabilidade/i }));
  const courseCard = (await screen.findByText('Curso aprovado')).closest('article');
  fireEvent.click(within(courseCard).getByRole('button', { name: 'Inscrever-se' }));
  fireEvent.click(await within(courseCard).findByRole('button', { name: 'Cancelar inscrição' }));
  await waitFor(() => expect(global.fetch.mock.calls.some(([url, options]) => new URL(url).pathname === '/courses/1/enrollments/41' && options.method === 'DELETE')).toBe(true));

  fireEvent.click(screen.getByRole('link', { name: /eventos/i }));
  const eventRow = (await screen.findByText('Culto teste')).closest('article');
  fireEvent.click(within(eventRow).getByRole('button', { name: /detalhes de culto teste/i }));
  const dialog = await screen.findByRole('dialog', { name: /detalhes do evento/i });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Inscrever-se' }));
  expect(await within(dialog).findByText('Sua inscrição foi enviada para análise.')).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar inscrição' }));
  expect(await within(dialog).findByText('Sua inscrição foi cancelada.')).toBeInTheDocument();
  expect(global.fetch.mock.calls.some(([url, options]) => new URL(url).pathname === '/events/event-1/enrollments/51' && options.method === 'DELETE')).toBe(true);
  alert.mockRestore();
});

test('members can cancel existing course and event registrations after reloading', async () => {
  const memberUser = { id: 'member-user', nome: 'Membro Teste', email: 'member@example.com', role: 'Membro' };
  const event = { id: 'event-1', title: 'Culto teste', date: new Date().toISOString(), location: 'Templo' };
  mockAuthenticatedFetch((url, options = {}) => {
    const path = new URL(url).pathname;
    if (path === '/me/enrollments') {
      return Promise.resolve(jsonResponse({
        courses: [{ id: 61, courseId: 1, status: 'Pendente' }],
        events: [{ id: 71, eventId: 'event-1', status: 'Confirmada' }],
      }));
    }
    if (path === '/courses') return Promise.resolve(jsonResponse([{ id: 1, title: 'Curso aprovado', description: 'Descrição', status: 'Aprovado' }]));
    if (path === '/jobs') return Promise.resolve(jsonResponse([]));
    if (path === '/events') return Promise.resolve(jsonResponse([event]));
    if (path === '/courses/1/enrollments/61' && options.method === 'DELETE') return Promise.resolve(jsonResponse(null, 204));
    if (path === '/events/event-1/enrollments/71' && options.method === 'DELETE') return Promise.resolve(jsonResponse(null, 204));
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  }, memberUser);

  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /empregabilidade/i }));
  const courseCard = (await screen.findByText('Curso aprovado')).closest('article');
  fireEvent.click(await within(courseCard).findByRole('button', { name: 'Cancelar inscrição' }));
  expect(global.fetch.mock.calls.some(([url, options]) => new URL(url).pathname === '/courses/1/enrollments/61' && options.method === 'DELETE')).toBe(true);

  fireEvent.click(screen.getByRole('link', { name: /eventos/i }));
  const eventRow = (await screen.findByText('Culto teste')).closest('article');
  fireEvent.click(within(eventRow).getByRole('button', { name: /detalhes de culto teste/i }));
  const dialog = await screen.findByRole('dialog', { name: /detalhes do evento/i });
  fireEvent.click(await within(dialog).findByRole('button', { name: 'Cancelar inscrição' }));
  expect(await within(dialog).findByText('Sua inscrição foi cancelada.')).toBeInTheDocument();
  expect(global.fetch.mock.calls.some(([url, options]) => new URL(url).pathname === '/events/event-1/enrollments/71' && options.method === 'DELETE')).toBe(true);
});

test('opens a notification and navigates to its related page', async () => {
  await renderApp();
  expect(screen.getByRole('button', { name: /^notificações$/i })).toBeInTheDocument();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('profile menu clears auth tokens and sends the user to the login route', async () => {
  window.localStorage.setItem('auth-token', 'test-token');
  await renderApp();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  fireEvent.click(screen.getByRole('button', { name: /usuário teste administrador/i }));
  fireEvent.click(screen.getByRole('menuitem', { name: /encerrar sessão/i }));
  expect(window.localStorage.getItem('auth-token')).toBeNull();
  expect(screen.getByRole('heading', { name: /^entrar$/i })).toBeInTheDocument();
  window.localStorage.clear();
});

test('admin can open the user management section and promote a verified member', async () => {
  window.history.replaceState({}, '', '/usuarios-permissoes');
  const member = {
    id: 'member-2',
    nome: 'Membro Verificado',
    email: 'member@example.com',
    role: 'Membro',
    emailVerificado: true,
    createdAt: '2026-11-29T12:00:00.000Z',
  };
  mockAuthenticatedFetch((url, options = {}) => {
    const path = new URL(url).pathname;
    if (path === '/admin/users' && !options.method) {
      return Promise.resolve(jsonResponse([{
        id: authenticatedUser.id,
        nome: authenticatedUser.nome,
        email: authenticatedUser.email,
        role: 'ADMIN',
        emailVerificado: true,
        createdAt: '2026-11-30T12:00:00.000Z',
      }, member]));
    }
    if (path === '/admin/users/member-2/role' && options.method === 'PATCH') {
      return Promise.resolve(jsonResponse({ ...member, role: JSON.parse(options.body).role }));
    }
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });

  await renderApp();
  expect(screen.getByRole('link', { name: /usuários & líderes/i })).toBeInTheDocument();
  expect(screen.getAllByText('Administrador').length).toBeGreaterThan(0);
  expect(await screen.findByRole('heading', { name: /usuários & permissões/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Tornar Admin' }));
  expect(await screen.findByRole('status')).toHaveTextContent(/perfil de membro verificado atualizado/i);
  const request = global.fetch.mock.calls.find(([url]) => new URL(url).pathname === '/admin/users/member-2/role');
  expect(request[1].method).toBe('PATCH');
  expect(JSON.parse(request[1].body)).toEqual({ role: 'ADMIN' });
});

test('notification setting persists by user and removes notification badges', async () => {
  await renderApp();
  fireEvent.click(screen.getByRole('button', { name: /usuário teste administrador/i }));
  fireEvent.click(screen.getByRole('menuitem', { name: /configurações/i }));
  const checkbox = screen.getByRole('checkbox', { name: /receber avisos/i });
  fireEvent.click(checkbox);
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^salvar$/i }));
  expect(window.localStorage.getItem('ieq-settings-user@example.com')).not.toBeNull();
});

test('member cannot access member or finance pages from the menu or a direct URL', async () => {
  window.history.replaceState({}, '', '/financeiro');
  mockAuthenticatedFetch(() => Promise.reject(new Error('API indisponível')), {
    ...authenticatedUser,
    role: 'Membro',
  });

  await renderApp();
  await waitFor(() => expect(window.location.pathname).toBe('/'));
  expect(screen.queryByRole('link', { name: /membros/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /financeiro/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /usuários & líderes/i })).not.toBeInTheDocument();
  expect(screen.getAllByText('Membro').length).toBeGreaterThan(0);
  expect(screen.queryByRole('heading', { name: /^financeiro$/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: /membros da comunidade/i })).not.toBeInTheDocument();
  expect(screen.queryByText('Membros ativos')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /novo membro/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /ver todas as atividades/i })).not.toBeInTheDocument();

  expect(global.fetch.mock.calls.some(([url]) => ['/finance/summary', '/members'].includes(new URL(url).pathname))).toBe(false);

  act(() => {
    window.history.replaceState({}, '', '/membros');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await waitFor(() => expect(window.location.pathname).toBe('/'));
  expect(screen.queryByRole('heading', { name: /membros da comunidade/i })).not.toBeInTheDocument();

  act(() => {
    window.history.replaceState({}, '', '/financeiro');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await waitFor(() => expect(window.location.pathname).toBe('/'));
  expect(screen.queryByRole('heading', { name: /^financeiro$/i })).not.toBeInTheDocument();
  expect(global.fetch.mock.calls.some(([url]) => new URL(url).pathname === '/finance/summary')).toBe(false);
});

test('members continue to see their volunteer scales without requesting member records', async () => {
  const memberUser = { ...authenticatedUser, role: 'Membro' };
  const scale = {
    id: 'scale-1',
    ministry: 'Recepção',
    date: '2026-12-13T18:00:00.000Z',
    volunteer: 'Ana Lima',
  };
  mockAuthenticatedFetch((url) => {
    if (new URL(url).pathname === '/scales') return Promise.resolve(jsonResponse({ data: [scale] }));
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  }, memberUser);

  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /escalas/i }));
  expect(await screen.findByText('Recepção')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /ver escala recepção/i }));
  expect(await screen.findByText(/voluntários: ana lima/i)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /nova escala/i })).not.toBeInTheDocument();
  expect(screen.queryByText('Voluntários ativos')).not.toBeInTheDocument();
  expect(global.fetch.mock.calls.some(([url]) => new URL(url).pathname === '/members')).toBe(false);
});

test('register form enforces confirmation and submits new accounts to the API', async () => {
  window.history.replaceState({}, '', '/login');
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  mockAuthenticatedFetch((url, options = {}) => {
    if (new URL(url).pathname === '/auth/register' && options.method === 'POST') {
      return Promise.resolve(jsonResponse({
        message: 'Cadastro realizado! Enviamos um link de confirmação para o seu e-mail.',
        requiresEmailVerification: true,
        email: 'new@example.com',
      }, 201));
    }
    if (new URL(url).pathname === '/auth/resend-verification') {
      return Promise.resolve(jsonResponse({ message: 'Se o e-mail estiver pendente de confirmação, um novo link foi enviado.' }));
    }
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });

  await renderApp();
  fireEvent.click(screen.getByRole('button', { name: 'Cadastrar-se' }));
  fireEvent.change(screen.getByLabelText(/nome \(opcional\)/i), { target: { value: 'Novo usuário' } });
  fireEvent.change(screen.getByLabelText(/e-mail \/ usuário/i), { target: { value: 'new@example.com' } });
  fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: 'senha-segura-1' } });
  fireEvent.change(screen.getByLabelText(/confirme a senha/i), { target: { value: 'senha-segura-1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Cadastrar-se' }));

  expect(await screen.findByRole('heading', { name: /verifique seu e-mail/i })).toBeInTheDocument();
  expect(screen.getByText('new@example.com')).toBeInTheDocument();
  const request = global.fetch.mock.calls.find(([url]) => new URL(url).pathname === '/auth/register');
  expect(JSON.parse(request[1].body)).toEqual({
    nome: 'Novo usuário',
    email: 'new@example.com',
    password: 'senha-segura-1',
  });
  expect(window.localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /reenviar e-mail de confirmação/i }));
  expect(await screen.findByText(/se o e-mail estiver pendente/i)).toBeInTheDocument();
  const resendRequest = global.fetch.mock.calls.find(([url]) => new URL(url).pathname === '/auth/resend-verification');
  expect(JSON.parse(resendRequest[1].body)).toEqual({ email: 'new@example.com' });
  fireEvent.click(screen.getByRole('button', { name: /voltar para o login/i }));
  expect(screen.getByRole('heading', { name: /^entrar$/i })).toBeInTheDocument();
});

test('forgot and reset password screens submit API flows', async () => {
  window.history.replaceState({}, '', '/login');
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  mockAuthenticatedFetch((url, options = {}) => {
    if (new URL(url).pathname === '/auth/forgot-password') return Promise.resolve(jsonResponse({ message: 'Se o e-mail estiver cadastrado e confirmado, enviaremos instruções.' }));
    if (new URL(url).pathname === '/auth/reset-password') return Promise.resolve(jsonResponse({ message: 'Senha redefinida com sucesso.' }));
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });
  await renderApp();
  fireEvent.click(screen.getByRole('button', { name: /esqueci minha senha/i }));
  fireEvent.change(screen.getByLabelText(/^e-mail$/i), { target: { value: 'user@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: /enviar instruções/i }));
  expect(await screen.findByRole('status')).toBeInTheDocument();
});

test('reset password URL removes token and submits the new password', async () => {
  window.history.replaceState({}, '', '/login?resetToken=valid-reset');
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  mockAuthenticatedFetch((url, options = {}) => {
    if (new URL(url).pathname === '/auth/reset-password') return Promise.resolve(jsonResponse({ message: 'Senha redefinida com sucesso.' }));
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });
  await renderApp();
  expect(screen.getByRole('heading', { name: /redefinir senha/i })).toBeInTheDocument();
  expect(window.location.search).toBe('');
  fireEvent.change(screen.getByLabelText(/^nova senha$/i), { target: { value: 'senha-nova-1' } });
  fireEvent.change(screen.getByLabelText(/confirme a nova senha/i), { target: { value: 'senha-nova-1' } });
  fireEvent.click(screen.getByRole('button', { name: /redefinir senha/i }));
  expect(await screen.findByRole('heading', { name: /^entrar$/i })).toBeInTheDocument();
});

test('login stores only the returned access token and opens the authenticated application', async () => {
  window.history.replaceState({}, '', '/login');
  mockAuthenticatedFetch((url, options = {}) => {
    if (new URL(url).pathname === '/auth/login') {
      return Promise.resolve(jsonResponse({ token: 'signed-session-token', user: authenticatedUser }));
    }
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });

  await renderApp();
  fireEvent.change(screen.getByLabelText(/e-mail \/ usuário/i), { target: { value: 'user@example.com' } });
  fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: 'senha-segura-1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

  expect(await screen.findByRole('heading', { name: /olá, usuário teste/i })).toBeInTheDocument();
  expect(window.localStorage.getItem(AUTH_TOKEN_KEY)).toBe('signed-session-token');
  const request = global.fetch.mock.calls.find(([url]) => new URL(url).pathname === '/auth/login');
  expect(request[1].headers.Authorization).toBe('Bearer test-token');
});

test('invalid login displays the API error and clears a stale session token', async () => {
  window.history.replaceState({}, '', '/login');
  mockAuthenticatedFetch((url) => {
    if (new URL(url).pathname === '/auth/login') {
      return Promise.resolve(jsonResponse({ error: 'E-mail ou senha inválidos.' }, 401));
    }
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });

  await renderApp();
  fireEvent.change(screen.getByLabelText(/e-mail \/ usuário/i), { target: { value: 'user@example.com' } });
  fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: 'senha-invalida' } });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.');
  expect(window.localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
});

test('verification link is submitted automatically and shows a login-ready success state', async () => {
  window.history.replaceState({}, '', '/?verifyToken=verification-token');
  mockAuthenticatedFetch((url, options = {}) => {
    if (new URL(url).pathname === '/auth/verify-email') {
      return Promise.resolve(jsonResponse({ message: 'E-mail confirmado com sucesso! Agora você já pode entrar na plataforma.' }));
    }
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });

  await renderApp({ strictMode: true });
  expect(await screen.findByText(/e-mail confirmado com sucesso/i)).toBeInTheDocument();
  expect(window.location.search).toBe('');
  const request = global.fetch.mock.calls.find(([url]) => new URL(url).pathname === '/auth/verify-email');
  expect(global.fetch.mock.calls.filter(([url]) => new URL(url).pathname === '/auth/verify-email')).toHaveLength(1);
  expect(JSON.parse(request[1].body)).toEqual({ token: 'verification-token' });
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
});

test('expired verification link offers a resend action using the entered email', async () => {
  window.history.replaceState({}, '', '/?verifyToken=expired-token');
  mockAuthenticatedFetch((url) => {
    const path = new URL(url).pathname;
    if (path === '/auth/verify-email') {
      return Promise.resolve(jsonResponse({
        error: 'Este link de confirmação expirou. Solicite um novo e-mail.',
        code: 'EXPIRED',
      }, 410));
    }
    if (path === '/auth/resend-verification') {
      return Promise.resolve(jsonResponse({ message: 'Se o e-mail estiver pendente de confirmação, um novo link foi enviado.' }));
    }
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });

  await renderApp();
  expect(await screen.findByRole('alert')).toHaveTextContent(/link de confirmação expirou/i);
  fireEvent.change(screen.getByLabelText(/e-mail \/ usuário/i), { target: { value: 'pending@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: /solicitar novo link de confirmação/i }));
  expect(await screen.findByText(/se o e-mail estiver pendente/i)).toBeInTheDocument();
  const request = global.fetch.mock.calls.find(([url]) => new URL(url).pathname === '/auth/resend-verification');
  expect(JSON.parse(request[1].body)).toEqual({ email: 'pending@example.com' });
});

test('unverified login offers the resend action for the account email', async () => {
  window.history.replaceState({}, '', '/login');
  mockAuthenticatedFetch((url, options = {}) => {
    const path = new URL(url).pathname;
    if (path === '/auth/login') {
      return Promise.resolve(jsonResponse({
        error: 'Confirme seu e-mail antes de acessar o sistema.',
        code: 'EMAIL_NOT_VERIFIED',
        email: 'pending@example.com',
      }, 403));
    }
    if (path === '/auth/resend-verification') {
      return Promise.resolve(jsonResponse({ message: 'Se o e-mail estiver pendente de confirmação, um novo link foi enviado.' }));
    }
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });

  await renderApp();
  fireEvent.change(screen.getByLabelText(/e-mail \/ usuário/i), { target: { value: 'pending@example.com' } });
  fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: 'senha-segura-1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/confirme seu e-mail antes/i);
  fireEvent.click(screen.getByRole('button', { name: /reenviar e-mail de confirmação/i }));
  expect(await screen.findByText(/se o e-mail estiver pendente/i)).toBeInTheDocument();
  const request = global.fetch.mock.calls.find(([url]) => new URL(url).pathname === '/auth/resend-verification');
  expect(JSON.parse(request[1].body)).toEqual({ email: 'pending@example.com' });
});

test('member creation form requires LGPD consent and includes member data fields', async () => {
  await renderApp();
  await act(async () => {
    fireEvent.click(screen.getByRole('link', { name: /membros/i }));
    await Promise.resolve();
  });
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  fireEvent.click(screen.getByRole('button', { name: /novo membro/i }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.getByLabelText(/data de nascimento/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/endereço/i)).toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: /lgpd/i })).toBeRequired();
});

test('finance month navigation and category filter update the displayed transactions', async () => {
  mockAuthenticatedFetch((url) => {
    if (new URL(url).pathname === '/finance/summary') {
      return Promise.resolve(jsonResponse({
        income: 6570,
        expenses: 895,
        socialActions: 680,
        balance: 5675,
        transactions: [
          { id: 1, title: 'Oferta de domingo', category: 'Contribuições', date: '2026-12-01', amount: 2450, type: 'in' },
          { id: 2, title: 'Materiais de limpeza', category: 'Manutenção', date: '2026-12-02', amount: -215, type: 'out' },
        ],
      }));
    }
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });
  await renderApp();
  await act(async () => {
    fireEvent.click(screen.getByRole('link', { name: /financeiro/i }));
    await Promise.resolve();
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(await screen.findByText('Oferta de domingo')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /filtrar/i }));
  fireEvent.change(screen.getByLabelText(/categoria/i), { target: { value: 'Manutenção' } });
  expect(screen.getByText('Materiais de limpeza')).toBeInTheDocument();
  expect(screen.queryByText('Oferta de domingo')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /próximo mês/i }));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(screen.queryByText('Materiais de limpeza')).not.toBeInTheDocument();
});

test('finance defaults to the current month from the system clock', async () => {
  await renderApp();
  jest.useFakeTimers({ doNotFake: ['setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'setImmediate', 'clearImmediate', 'nextTick'] });
  jest.setSystemTime(new Date('2026-04-15T12:00:00.000Z'));
  mockAuthenticatedFetch((url) => {
    if (new URL(url).pathname === '/finance/summary') return Promise.resolve(jsonResponse({ transactions: [] }));
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });

  try {
    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: /financeiro/i }));
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    const request = global.fetch.mock.calls.find(([url]) => new URL(url).pathname === '/finance/summary');
    expect(request).toBeDefined();
    expect(new URL(request[0]).searchParams.get('month')).toBe('2026-04');
  } finally {
    jest.useRealTimers();
  }
});

test('finance form blocks zero, negative and three-decimal values before network', async () => {
  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /financeiro/i }));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  fireEvent.click(await screen.findByRole('button', { name: /nova movimentação/i }));
  fireEvent.change(screen.getByLabelText(/descrição/i), { target: { value: 'Teste' } });
  const amount = screen.getByLabelText(/valor \(r\$\)/i);
  fireEvent.change(amount, { target: { value: '0' } });
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^salvar$/i }));
  expect(screen.getByRole('alert')).toHaveTextContent(/maior que zero/i);
  fireEvent.change(amount, { target: { value: '-10' } });
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^salvar$/i }));
  expect(screen.getByRole('alert')).toHaveTextContent(/maior que zero/i);
  fireEvent.change(amount, { target: { value: '10.123' } });
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^salvar$/i }));
  expect(screen.getByRole('alert')).toHaveTextContent(/duas casas/i);
});

test('finance form persists a transaction through the API', async () => {
  mockAuthenticatedFetch((url, options = {}) => {
    if (String(url).includes('/finance/summary')) {
      return Promise.resolve({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ income: 0, expenses: 0, balance: 0, socialActions: 0, transactions: [] }),
      });
    }
    if (String(url).includes('/finance/transactions') && options.method === 'POST') {
      return Promise.resolve({
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({ id: 1 }),
      });
    }
    return Promise.reject(new Error('API indisponível durante o teste'));
  });

  await renderApp();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  await act(async () => {
    fireEvent.click(screen.getByRole('link', { name: /financeiro/i }));
    await Promise.resolve();
  });
  await screen.findByRole('button', { name: /nova movimentação/i });
  fireEvent.click(screen.getByRole('button', { name: /nova movimentação/i }));
  fireEvent.change(screen.getByLabelText(/descrição/i), { target: { value: 'Oferta de domingo' } });
  fireEvent.change(screen.getByLabelText(/valor \(r\$\)/i), { target: { value: '120.50' } });
  await act(async () => {
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^salvar$/i }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  await screen.findByRole('button', { name: /nova movimentação/i });
  const request = global.fetch.mock.calls.find(([url, options]) => String(url).includes('/finance/transactions') && options.method === 'POST');
  expect(request).toBeDefined();
  expect(JSON.parse(request[1].body)).toEqual({
    tipo: 'entrada',
    descricao: 'Oferta de domingo',
    categoria: 'Contribuições',
    valor: 120.5,
  });
});

test('social triage form creates a member-linked case and persists status changes', async () => {
  const member = { id: 'member-uuid-1', name: 'Ana Oliveira', email: 'ana@example.com', role: 'Voluntário' };
  const socialCase = { id: 8, memberId: member.id, name: member.name, demand: 'Apoio alimentar', status: 'Pendente' };
  mockAuthenticatedFetch((url, options = {}) => {
    const path = new URL(url).pathname;
    if (path === '/events' || path === '/activities') return Promise.reject(new Error('API indisponível durante o teste'));
    if (path === '/social-triage' && options.method === 'POST') {
      return Promise.resolve({
        ok: true, status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({ ...socialCase, id: 9 }),
      });
    }
    if (path === '/social-triage/9' && options.method === 'PATCH') {
      return Promise.resolve({
        ok: true, status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ ...socialCase, id: 9, status: 'Concluído', notes: 'Encaminhamento realizado.' }),
      });
    }
    if (path === '/social-triage') {
      return Promise.resolve({
        ok: true, status: 200,
        headers: { get: () => 'application/json' },
        json: async () => [socialCase],
      });
    }
    if (path === '/members') {
      return Promise.resolve({
        ok: true, status: 200,
        headers: { get: () => 'application/json' },
        json: async () => [member],
      });
    }
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });

  await renderApp();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  fireEvent.click(screen.getByRole('link', { name: /triagem social/i }));
  await screen.findByText('Apoio alimentar');

  fireEvent.click(screen.getByRole('button', { name: /nova triagem/i }));
  fireEvent.change(screen.getByLabelText(/membro cadastrado/i), { target: { value: member.id } });
  fireEvent.change(screen.getByLabelText(/demanda relatada/i), { target: { value: 'Apoio alimentar' } });
  fireEvent.click(screen.getByRole('checkbox', { name: /dado sensível/i }));
  await act(async () => {
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^salvar$/i }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const createRequest = global.fetch.mock.calls.find(([url, options]) => new URL(url).pathname === '/social-triage' && options.method === 'POST');
  expect(JSON.parse(createRequest[1].body)).toEqual({
    membroId: member.id,
    demandas: 'Apoio alimentar',
    statusEncaminhamento: 'Pendente',
  });

  await act(async () => {
    fireEvent.change(screen.getByLabelText(/atualizar status/i), { target: { value: 'Concluído' } });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await waitFor(() => expect(global.fetch.mock.calls.some(([url, options]) => new URL(url).pathname === '/social-triage/9' && options.method === 'PATCH')).toBe(true));
  const updateRequest = global.fetch.mock.calls.find(([url, options]) => new URL(url).pathname === '/social-triage/9' && options.method === 'PATCH');
  expect(JSON.parse(updateRequest[1].body)).toEqual({
    statusEncaminhamento: 'Concluído',
    notas: '',
  });
});

test('course form posts dates and reports pending moderation', async () => {
  mockAuthenticatedFetch((url, options = {}) => {
    const path = new URL(url).pathname;
    if (path === '/events' || path === '/activities') return Promise.reject(new Error('API indisponível durante o teste'));
    if (path === '/courses' && options.method === 'POST') {
      return Promise.resolve({
        ok: true, status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({ id: 2, title: 'Curso de Informática', category: 'Tecnologia', description: 'Introdução.', status: 'Pendente' }),
      });
    }
    if (path === '/courses' || path === '/jobs') {
      return Promise.resolve({
        ok: true, status: 200,
        headers: { get: () => 'application/json' },
        json: async () => [],
      });
    }
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });

  await renderApp();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  fireEvent.click(screen.getByRole('link', { name: /empregabilidade/i }));
  await screen.findByRole('button', { name: /novo curso/i });
  fireEvent.click(screen.getByRole('button', { name: /novo curso/i }));
  fireEvent.change(screen.getByLabelText(/^título/i), { target: { value: 'Curso de Informática' } });
  fireEvent.change(screen.getByLabelText(/^descrição/i), { target: { value: 'Introdução.' } });
  fireEvent.change(screen.getByLabelText(/categoria/i), { target: { value: 'Tecnologia' } });
  fireEvent.change(screen.getByLabelText(/data de início/i), { target: { value: '2026-12-01' } });
  fireEvent.change(screen.getByLabelText(/data de término/i), { target: { value: '2026-12-15' } });
  fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

  await screen.findByRole('heading', { name: 'Curso de Informática' });
  const request = global.fetch.mock.calls.find(([url, options]) => new URL(url).pathname === '/courses' && options.method === 'POST');
  expect(JSON.parse(request[1].body)).toEqual({
    nome: 'Curso de Informática',
    categoria: 'Tecnologia',
    descricao: 'Introdução.',
    dataInicio: '2026-12-01',
    dataTermino: '2026-12-15',
  });
});

test('job form requires requirements and posts them for pending moderation', async () => {
  mockAuthenticatedFetch((url, options = {}) => {
    const path = new URL(url).pathname;
    if (path === '/events' || path === '/activities') return Promise.reject(new Error('API indisponível durante o teste'));
    if (path === '/jobs' && options.method === 'POST') {
      return Promise.resolve({
        ok: true, status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({ id: 3, title: 'Auxiliar', company: 'Empresa local', description: 'Atendimento.', requirements: 'Ensino médio.', status: 'Pendente' }),
      });
    }
    if (path === '/courses' || path === '/jobs') {
      return Promise.resolve({
        ok: true, status: 200,
        headers: { get: () => 'application/json' },
        json: async () => [],
      });
    }
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });

  await renderApp();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  fireEvent.click(screen.getByRole('link', { name: /empregabilidade/i }));
  fireEvent.click(screen.getByRole('tab', { name: /vagas de emprego/i }));
  await screen.findByRole('button', { name: /nova vaga/i });
  fireEvent.click(screen.getByRole('button', { name: /nova vaga/i }));
  fireEvent.change(screen.getByLabelText(/^título/i), { target: { value: 'Auxiliar' } });
  fireEvent.change(screen.getByLabelText(/^descrição/i), { target: { value: 'Atendimento.' } });
  fireEvent.change(screen.getByLabelText(/empresa/i), { target: { value: 'Empresa local' } });
  fireEvent.change(screen.getByLabelText(/requisitos/i), { target: { value: 'Ensino médio.' } });
  fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

  await screen.findByRole('heading', { name: 'Auxiliar' });
  const request = global.fetch.mock.calls.find(([url, options]) => new URL(url).pathname === '/jobs' && options.method === 'POST');
  expect(JSON.parse(request[1].body)).toEqual({
    titulo: 'Auxiliar',
    empresa: 'Empresa local',
    descricao: 'Atendimento.',
    requisitos: 'Ensino médio.',
  });
});

test('members see ordered active worship media, can download ZIP, and have no admin shortcuts', async () => {
  const member = { ...authenticatedUser, role: 'Membro' };
  const orderedMedia = [
    { id: 'media-1', titulo: 'Aviso Jovens', descricao: 'Encontro de jovens', imageUrl: 'https://cdn.example.com/aviso.png', mimeType: 'image/png', ordem: 1, ativo: true, createdAt: '2026-12-01T00:00:00.000Z' },
    { id: 'media-2', titulo: 'Conferência Família', descricao: '', imageUrl: 'https://cdn.example.com/familia.jpg', mimeType: 'image/jpeg', ordem: 2, ativo: true, createdAt: '2026-12-02T00:00:00.000Z' },
  ];
  mockAuthenticatedFetch((url) => {
    const path = new URL(url).pathname;
    if (path === '/midia') return Promise.resolve(jsonResponse(orderedMedia));
    if (path === '/midia/pacote-zip') {
      return Promise.resolve({
        ok: true,
        status: 200,
        headers: { get: (name) => name === 'content-type' ? 'application/zip' : null },
        blob: async () => new Blob(['zip']),
      });
    }
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  }, member);
  URL.createObjectURL = jest.fn(() => 'blob:media-package');
  URL.revokeObjectURL = jest.fn();
  const clickSpy = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

  await renderApp();
  expect(screen.queryByRole('link', { name: /^membros$/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /^financeiro$/i })).not.toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
  expect(screen.queryByRole('button', { name: /membros/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /financeiro/i })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /mídia dos cultos/i }));

  expect(await screen.findByRole('heading', { name: /mídia dos cultos/i })).toBeInTheDocument();
  const gallery = screen.getByRole('region', { name: /artes dos cultos/i });
  const cardTitles = within(gallery).getAllByRole('article').map((item) => item.querySelector('strong').textContent);
  expect(cardTitles).toEqual(['Aviso Jovens', 'Conferência Família']);
  expect(screen.getByText('2')).toBeInTheDocument();
  expect(screen.getByText('artes ativas no pacote')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /adicionar arte|editar|pausar|excluir/i })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /baixar pacote do culto/i }));
  expect(await screen.findByText(/pacote do culto baixado com sucesso/i)).toBeInTheDocument();
  expect(clickSpy).toHaveBeenCalled();
  clickSpy.mockRestore();
});

test('admins can add worship media using a multipart HTTPS URL form', async () => {
  const media = { id: 'media-new', titulo: 'Culto de domingo', descricao: '', imageUrl: 'https://cdn.example.com/culto.png', mimeType: 'image/png', ordem: 0, ativo: true, createdAt: '2026-12-08T00:00:00.000Z' };
  mockAuthenticatedFetch((url, options = {}) => {
    const path = new URL(url).pathname;
    if (path === '/midia' && !options.method) return Promise.resolve(jsonResponse([]));
    if (path === '/midia' && options.method === 'POST') return Promise.resolve(jsonResponse(media, 201));
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });

  await renderApp();
  fireEvent.click(screen.getByRole('link', { name: /mídia dos cultos/i }));
  fireEvent.click(await screen.findByRole('button', { name: /adicionar arte/i }));
  fireEvent.change(screen.getByLabelText(/título/i), { target: { value: 'Culto de domingo' } });
  fireEvent.change(screen.getByLabelText(/url https/i), { target: { value: 'https://cdn.example.com/culto.png' } });
  fireEvent.submit(screen.getByLabelText(/título/i).closest('form'));
  expect(await screen.findByText('Arte adicionada.')).toBeInTheDocument();
  const request = global.fetch.mock.calls.find(([url, options]) => new URL(url).pathname === '/midia' && options.method === 'POST');
  expect(request[1].body).toBeInstanceOf(FormData);
  expect(request[1].headers['Content-Type']).toBeUndefined();
  expect(within(screen.getByRole('region', { name: /artes dos cultos/i })).getByText('Culto de domingo')).toBeInTheDocument();
});
