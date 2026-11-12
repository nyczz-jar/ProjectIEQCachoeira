const runtimeConfig = typeof window !== 'undefined' ? window.__IEQ_CONFIG__ : undefined;
const configuredUrl = runtimeConfig?.apiUrl || process.env.REACT_APP_API_URL || process.env.VITE_API_URL;

export const API_BASE_URL = (configuredUrl || 'https://backend-projectieqcachoeira.onrender.com').replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 60000;

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('A API demorou para responder. Tente novamente.');
    }
    throw new Error(`Não foi possível conectar à API: ${error.message}`);
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const contentType = response.headers.get('content-type') || '';
    let body = null;
    if (contentType.includes('application/json')) {
      try {
        body = await response.json();
      } catch (error) {
        throw new Error(`A API respondeu com HTTP ${response.status}, mas enviou JSON inválido.`);
      }
    }
    const message = body?.message || body?.error;
    throw new Error(message ? `${message} (HTTP ${response.status})` : `A rota ${path} respondeu com HTTP ${response.status}.`);
  }

  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') || '';
  return contentType.includes('application/json') ? response.json() : null;
}

function get(path) {
  return request(path);
}

function post(path, payload) {
  return request(path, { method: 'POST', body: JSON.stringify(payload) });
}

export const getMembers = () => get('/members');
export const createMember = (payload) => post('/members', payload);
export const updateMember = (id, payload) => request(`/members/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) });
export const getEvents = () => get('/events');
export const createEvent = (payload) => post('/events', payload);
export const getRecentActivities = () => get('/activities');
export const getDashboardSummary = () => get('/dashboard/summary');
export const getScales = () => get('/scales');
export const createScale = (payload) => post('/scales', payload);
export const getSocialCases = () => request('/social-triage').catch((error) => {
  if (!error.message.includes('HTTP 404')) throw error;
  return get('/social-riage');
});
export const createSocialCase = (payload) => post('/social-triage', {
  membroId: payload.memberId ?? payload.membroId,
  demandas: payload.demand ?? payload.demandas,
  ...(payload.notes !== undefined ? { notas: payload.notes } : {}),
  statusEncaminhamento: payload.status ?? payload.statusEncaminhamento ?? 'Pendente',
});
export const updateSocialCase = (id, payload) => request(`/social-triage/${encodeURIComponent(id)}`, {
  method: 'PATCH',
  body: JSON.stringify({
    ...(payload.status !== undefined ? { statusEncaminhamento: payload.forwarded ? 'Encaminhado' : payload.status } : {}),
    ...(payload.notes !== undefined ? { notas: payload.notes } : {}),
  }),
});
export const getCourses = () => get('/courses');
export const createCourse = (payload) => post('/courses', {
  nome: payload.title ?? payload.nome,
  ...(payload.category || payload.categoria ? { categoria: payload.category ?? payload.categoria } : {}),
  descricao: payload.description ?? payload.descricao,
  ...(payload.startDate || payload.dataInicio ? { dataInicio: payload.startDate ?? payload.dataInicio } : {}),
  ...(payload.endDate || payload.dataTermino ? { dataTermino: payload.endDate ?? payload.dataTermino } : {}),
});
export const getJobs = () => get('/jobs');
export const createJob = (payload) => post('/jobs', {
  titulo: payload.title ?? payload.titulo,
  ...(payload.company || payload.empresa ? { empresa: payload.company ?? payload.empresa } : {}),
  descricao: payload.description ?? payload.descricao,
  requisitos: payload.requirements ?? payload.requisitos,
});
export const getFinanceSummary = (month) => get(`/finance/summary${month ? `?month=${encodeURIComponent(month)}` : ''}`);
export const createFinancialTransaction = (payload) => post('/finance/transactions', payload);
