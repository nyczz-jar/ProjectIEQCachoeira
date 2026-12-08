const runtimeConfig = typeof window !== 'undefined' ? window.__IEQ_CONFIG__ : undefined;
const configuredUrl = runtimeConfig?.apiUrl || process.env.REACT_APP_API_URL || process.env.VITE_API_URL;

export const API_BASE_URL = (configuredUrl || 'https://backend-projectieqcachoeira.onrender.com').replace(/\/+$/, '');
export const AUTH_TOKEN_KEY = 'auth-token';
export const AUTH_REFRESH_TOKEN_KEY = 'auth-refresh-token';
const REQUEST_TIMEOUT_MS = 60000;
let refreshPromise = null;

function getAuthToken() {
  return typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_TOKEN_KEY) : null;
}

async function request(path, options = {}, responseType = 'json') {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;
  const token = getAuthToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const requestContentType = options.body && !isFormData ? { 'Content-Type': 'application/json' } : {};
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...requestContentType,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    if (response.status === 401 && path !== '/auth/refresh' && !options._skipRefresh) {
      const refreshToken = typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_REFRESH_TOKEN_KEY) : null;
      if (refreshToken) {
        if (!refreshPromise) {
          refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
          }).finally(() => { refreshPromise = null; });
        }
        const refreshResponse = await refreshPromise;
        if (refreshResponse.ok) {
          const refreshed = await refreshResponse.json();
          window.localStorage.setItem(AUTH_TOKEN_KEY, refreshed.token);
          if (refreshed.refreshToken) window.localStorage.setItem(AUTH_REFRESH_TOKEN_KEY, refreshed.refreshToken);
          response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            signal: controller.signal,
            headers: {
              Accept: 'application/json',
              ...requestContentType,
              Authorization: `Bearer ${refreshed.token}`,
              ...options.headers,
            },
          });
        }
      }
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('A API demorou para responder. Tente novamente.');
    }
    throw new Error(`Não foi possível conectar à API: ${error.message}`);
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.localStorage.removeItem(AUTH_REFRESH_TOKEN_KEY);
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }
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
    const error = new Error(message ? `${message} (HTTP ${response.status})` : `A rota ${path} respondeu com HTTP ${response.status}.`);
    error.status = response.status;
    error.code = body?.code;
    error.email = body?.email;
    throw error;
  }

  if (response.status === 204) return null;
  if (responseType === 'blob') return response.blob();
  const responseContentType = response.headers.get('content-type') || '';
  return responseContentType.includes('application/json') ? response.json() : null;
}

function get(path) {
  return request(path);
}

function post(path, payload) {
  return request(path, { method: 'POST', body: JSON.stringify(payload) });
}

function withQuery(path, params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  const queryString = query.toString();
  return `${path}${queryString ? `?${queryString}` : ''}`;
}

export const register = (payload) => post('/auth/register', payload);
export const login = (payload) => post('/auth/login', payload);
export const getCurrentUser = () => get('/auth/me');
export const verifyEmail = (token) => post('/auth/verify-email', { token });
export const resendVerification = (email) => post('/auth/resend-verification', { email });
export const forgotPassword = (email) => post('/auth/forgot-password', { email });
export const resetPassword = (token, password) => post('/auth/reset-password', { token, password });
export const changePassword = (currentPassword, password) => post('/auth/change-password', { currentPassword, password });
export const logoutSession = () => post('/auth/logout', {
  refreshToken: typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_REFRESH_TOKEN_KEY) : null,
});
export const logoutAllSessions = () => post('/auth/logout-all', {});
export const getAdminUsers = () => get('/admin/users');
export const updateUserRole = (id, role) => request(`/admin/users/${encodeURIComponent(id)}/role`, {
  method: 'PATCH',
  body: JSON.stringify({ role }),
});
export const getMembers = (params = {}) => get(`/members${params.page || params.search ? `?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== '').map(([key, value]) => [key, String(value)])).toString()}` : ''}`);
export const createMember = (payload) => post('/members', {
  name: payload.name ?? payload.fullName,
  email: payload.email,
  role: payload.role,
  status: payload.status ?? 'Ativo',
  birthDate: payload.birthDate,
  address: payload.address,
  phone: payload.phone,
  lgpdAccepted: payload.lgpdAccepted === true || payload.lgpdAccepted === 'true',
});
export const updateMember = (id, payload) => request(`/members/${encodeURIComponent(id)}`, {
  method: 'PUT',
  body: JSON.stringify({
    ...(payload.name !== undefined || payload.fullName !== undefined ? { name: payload.name ?? payload.fullName } : {}),
    ...(payload.email !== undefined ? { email: payload.email } : {}),
    ...(payload.role !== undefined ? { role: payload.role } : {}),
    ...(payload.status !== undefined ? { status: payload.status } : {}),
    ...(payload.birthDate !== undefined ? { birthDate: payload.birthDate } : {}),
    ...(payload.address !== undefined ? { address: payload.address } : {}),
    ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
    ...(payload.lgpdAccepted !== undefined ? { lgpdAccepted: payload.lgpdAccepted === true || payload.lgpdAccepted === 'true' } : {}),
  }),
});
export const getEvents = (params = {}) => get(withQuery('/events', params));
export const createEvent = (payload) => post('/events', payload);
export const getRecentActivities = () => get('/activities');
export const getDashboardSummary = () => get('/dashboard/summary');
export const getNotificationSummary = () => get('/notifications/summary');
export const getScales = (params = {}) => get(withQuery('/scales', params));
export const createScale = (payload) => post('/scales', payload);
export const getSocialCases = (params = {}) => request(withQuery('/social-triage', params)).catch((error) => {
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
export const getCourses = (params = {}) => get(withQuery('/courses', params));
export const createCourse = (payload) => post('/courses', {
  nome: payload.title ?? payload.nome,
  ...(payload.category || payload.categoria ? { categoria: payload.category ?? payload.categoria } : {}),
  descricao: payload.description ?? payload.descricao,
  ...(payload.startDate || payload.dataInicio ? { dataInicio: payload.startDate ?? payload.dataInicio } : {}),
  ...(payload.endDate || payload.dataTermino ? { dataTermino: payload.endDate ?? payload.dataTermino } : {}),
});
export const updateCourse = (id, payload) => request(`/courses/${encodeURIComponent(id)}`, {
  method: 'PUT',
  body: JSON.stringify({
    ...(payload.title !== undefined ? { nome: payload.title } : {}),
    ...(payload.category !== undefined ? { categoria: payload.category } : {}),
    ...(payload.description !== undefined ? { descricao: payload.description } : {}),
    ...(payload.startDate !== undefined ? { dataInicio: payload.startDate } : {}),
    ...(payload.endDate !== undefined ? { dataTermino: payload.endDate } : {}),
  }),
});
export const cancelCourse = (id) => request(`/courses/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const getJobs = (params = {}) => get(withQuery('/jobs', params));
export const createJob = (payload) => post('/jobs', {
  titulo: payload.title ?? payload.titulo,
  ...(payload.company || payload.empresa ? { empresa: payload.company ?? payload.empresa } : {}),
  descricao: payload.description ?? payload.descricao,
  requisitos: payload.requirements ?? payload.requisitos,
});
export const updateJob = (id, payload) => request(`/jobs/${encodeURIComponent(id)}`, {
  method: 'PUT',
  body: JSON.stringify({
    ...(payload.title !== undefined ? { titulo: payload.title } : {}),
    ...(payload.company !== undefined ? { empresa: payload.company } : {}),
    ...(payload.description !== undefined ? { descricao: payload.description } : {}),
    ...(payload.requirements !== undefined ? { requisitos: payload.requirements } : {}),
  }),
});
export const cancelJob = (id) => request(`/jobs/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const getFinanceSummary = (month, params = {}) => get(withQuery('/finance/summary', { ...params, ...(month ? { month } : {}) }));
export const createFinancialTransaction = (payload) => post('/finance/transactions', payload);
export const getCultoMedia = () => get('/midia');
export const createCultoMedia = (payload) => request('/midia', {
  method: 'POST',
  body: payload,
});
export const updateCultoMedia = (id, payload) => {
  const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;
  return request(`/midia/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: isFormData ? payload : JSON.stringify(payload),
  });
};
export const reorderCultoMedia = (orderedIds) => request('/midia/reordenar', {
  method: 'PATCH',
  body: JSON.stringify({ orderedIds }),
});
export const deleteCultoMedia = (id) => request(`/midia/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const downloadCultoMediaPackage = () => request('/midia/pacote-zip', {}, 'blob');
export const moderateCourse = (id, status, reason) => request(`/courses/${encodeURIComponent(id)}/moderation`, { method: 'PATCH', body: JSON.stringify({ status, reason }) });
export const moderateJob = (id, status, reason) => request(`/jobs/${encodeURIComponent(id)}/moderation`, { method: 'PATCH', body: JSON.stringify({ status, reason }) });
export const enrollEvent = (id) => post(`/events/${encodeURIComponent(id)}/enrollments`);
export const getEventEnrollments = (id, params = {}) => get(withQuery(`/events/${encodeURIComponent(id)}/enrollments`, params));
export const getMyEnrollments = () => get('/me/enrollments');
export const updateEventEnrollment = (eventId, enrollmentId, status, note) => request(`/events/${encodeURIComponent(eventId)}/enrollments/${encodeURIComponent(enrollmentId)}`, { method: 'PATCH', body: JSON.stringify({ status, ...(note !== undefined ? { note } : {}) }) });
export const cancelEventEnrollment = (eventId, enrollmentId) => request(`/events/${encodeURIComponent(eventId)}/enrollments/${encodeURIComponent(enrollmentId)}`, { method: 'DELETE' });
export const enrollCourse = (id, payload = {}) => post(`/courses/${encodeURIComponent(id)}/enrollments`, payload);
export const enrollJob = (id, payload = {}) => post(`/jobs/${encodeURIComponent(id)}/applications`, payload);
export const getCourseEnrollments = (id, params = {}) => get(withQuery(`/courses/${encodeURIComponent(id)}/enrollments`, params));
export const updateCourseEnrollment = (courseId, enrollmentId, status, note) => request(`/courses/${encodeURIComponent(courseId)}/enrollments/${encodeURIComponent(enrollmentId)}`, { method: 'PATCH', body: JSON.stringify({ status, ...(note !== undefined ? { note } : {}) }) });
export const cancelCourseEnrollment = (courseId, enrollmentId) => request(`/courses/${encodeURIComponent(courseId)}/enrollments/${encodeURIComponent(enrollmentId)}`, { method: 'DELETE' });
export const getJobApplications = (id, params = {}) => get(withQuery(`/jobs/${encodeURIComponent(id)}/applications`, params));
export const updateJobApplication = (jobId, applicationId, status, note) => request(`/jobs/${encodeURIComponent(jobId)}/applications/${encodeURIComponent(applicationId)}`, { method: 'PATCH', body: JSON.stringify({ status, ...(note !== undefined ? { note } : {}) }) });
