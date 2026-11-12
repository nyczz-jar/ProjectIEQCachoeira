import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';

const originalFetch = global.fetch;

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  global.fetch = jest.fn().mockRejectedValue(new Error('API indisponível durante o teste'));
});

afterEach(() => {
  global.fetch = originalFetch;
});

test('renders the IEQ Cachoeira dashboard and fixed navigation', async () => {
  render(<App />);
  expect(screen.getByText('IEQ Cachoeira')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /olá, pastor carlos/i })).toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: /navegação principal/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /triagem social/i })).toHaveAttribute('href', '/triagem');
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('dashboard renders metrics and activity from the summary API', async () => {
  const future = new Date(Date.now() + 86400000).toISOString();
  global.fetch.mockImplementation((url) => {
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

  render(<App />);
  expect(await screen.findByText('37')).toBeInTheDocument();
  expect(screen.getByText('Culto desta semana')).toBeInTheDocument();
  expect(screen.getByText('Novo cadastro real')).toBeInTheDocument();
  expect(screen.queryByText('248')).not.toBeInTheDocument();
});

test('navigates to members without reloading the application', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('link', { name: /membros/i }));
  expect(screen.getByRole('heading', { name: /membros da comunidade/i })).toBeInTheDocument();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('shows the confidentiality notice on social triage', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('link', { name: /triagem social/i }));
  expect(screen.getByRole('heading', { name: /triagem social/i })).toBeInTheDocument();
  expect(screen.getByText(/confidencialidade e lgpd/i)).toBeInTheDocument();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('switches between courses and job listings', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('link', { name: /empregabilidade/i }));
  expect(screen.getByRole('heading', { name: /empregabilidade e cursos/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: /vagas de emprego/i }));
  expect(screen.getByRole('heading', { name: /atendente de loja/i })).toBeInTheDocument();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('opens a notification and navigates to its related page', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /notificações, 2 não lidas/i }));
  fireEvent.click(screen.getByRole('button', { name: /triagens sociais pendentes/i }));
  expect(screen.getByRole('heading', { name: /triagem social/i })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /notificações, 2 não lidas/i })).not.toBeInTheDocument();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('profile menu clears auth tokens and sends the user to the login route', async () => {
  window.localStorage.setItem('auth-token', 'test-token');
  render(<App />);
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  fireEvent.click(screen.getByRole('button', { name: /pr\. carlos administrador/i }));
  fireEvent.click(screen.getByRole('menuitem', { name: /encerrar sessão/i }));
  expect(window.localStorage.getItem('auth-token')).toBeNull();
  expect(screen.getByRole('heading', { name: /sessão encerrada/i })).toBeInTheDocument();
  window.localStorage.clear();
});

test('member creation form requires LGPD consent and includes member data fields', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('link', { name: /membros/i }));
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  fireEvent.click(screen.getByRole('button', { name: /novo membro/i }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.getByLabelText(/data de nascimento/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/endereço/i)).toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: /lgpd/i })).toBeRequired();
});

test('finance month navigation and category filter update the displayed transactions', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('link', { name: /financeiro/i }));
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  expect(screen.getByText('Oferta de domingo')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /filtrar/i }));
  fireEvent.change(screen.getByLabelText(/categoria/i), { target: { value: 'Manutenção' } });
  expect(screen.getByText('Materiais de limpeza')).toBeInTheDocument();
  expect(screen.queryByText('Oferta de domingo')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /próximo mês/i }));
  expect(screen.queryByText('Materiais de limpeza')).not.toBeInTheDocument();
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
});

test('finance form persists a transaction through the API', async () => {
  global.fetch.mockImplementation((url, options = {}) => {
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

  render(<App />);
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  fireEvent.click(screen.getByRole('link', { name: /financeiro/i }));
  await screen.findByRole('button', { name: /nova movimentação/i });
  fireEvent.click(screen.getByRole('button', { name: /nova movimentação/i }));
  fireEvent.change(screen.getByLabelText(/descrição/i), { target: { value: 'Oferta de domingo' } });
  fireEvent.change(screen.getByLabelText(/valor \(r\$\)/i), { target: { value: '120.50' } });
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^salvar$/i }));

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
  global.fetch.mockImplementation((url, options = {}) => {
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

  render(<App />);
  await screen.findByText('Não foi possível conectar à API.', { exact: true });
  fireEvent.click(screen.getByRole('link', { name: /triagem social/i }));
  await screen.findByText('Apoio alimentar');

  fireEvent.click(screen.getByRole('button', { name: /nova triagem/i }));
  fireEvent.change(screen.getByLabelText(/membro cadastrado/i), { target: { value: member.id } });
  fireEvent.change(screen.getByLabelText(/demanda relatada/i), { target: { value: 'Apoio alimentar' } });
  fireEvent.click(screen.getByRole('checkbox', { name: /dado sensível/i }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^salvar$/i }));

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const createRequest = global.fetch.mock.calls.find(([url, options]) => new URL(url).pathname === '/social-triage' && options.method === 'POST');
  expect(JSON.parse(createRequest[1].body)).toEqual({
    membroId: member.id,
    demandas: 'Apoio alimentar',
    statusEncaminhamento: 'Pendente',
  });

  fireEvent.change(screen.getByLabelText(/atualizar status/i), { target: { value: 'Concluído' } });
  await waitFor(() => expect(global.fetch.mock.calls.some(([url, options]) => new URL(url).pathname === '/social-triage/9' && options.method === 'PATCH')).toBe(true));
  const updateRequest = global.fetch.mock.calls.find(([url, options]) => new URL(url).pathname === '/social-triage/9' && options.method === 'PATCH');
  expect(JSON.parse(updateRequest[1].body)).toEqual({
    statusEncaminhamento: 'Concluído',
    notas: '',
  });
});

test('course form posts dates and reports pending moderation', async () => {
  global.fetch.mockImplementation((url, options = {}) => {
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

  render(<App />);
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
  global.fetch.mockImplementation((url, options = {}) => {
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

  render(<App />);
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
