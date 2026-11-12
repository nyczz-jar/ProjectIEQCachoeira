import { fireEvent, render, screen } from '@testing-library/react';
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
  fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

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
