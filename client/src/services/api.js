const API_BASE = import.meta.env.VITE_API_URL || '/api';

let accessToken = null;
let refreshPromise = null;

export function setAccessToken(token) {
  accessToken = token || null;
}

export function clearAccessToken() {
  accessToken = null;
}

export function hasAccessToken() {
  return Boolean(accessToken);
}

export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data?.accessToken) {
        clearAccessToken();
        throw new ApiError(
          res.status,
          data?.error?.code || 'SESSION_EXPIRED',
          data?.error?.message || 'Session expired.'
        );
      }
      setAccessToken(data.accessToken);
      return data;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function request(path, options = {}, retryOn401 = true) {
  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 401 && retryOn401 && !path.startsWith('/auth/')) {
    await refreshAccessToken();
    return request(path, options, false);
  }

  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const fallbackMessage =
      res.status === 502 || res.status === 504
        ? 'Backend server is unreachable. Please make sure the backend is running (npm run dev:server).'
        : `Request failed (${res.status})`;

    throw new ApiError(
      res.status,
      data?.error?.code || 'REQUEST_FAILED',
      data?.error?.message || fallbackMessage,
      data?.error?.details || null
    );
  }

  return data;
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }, false),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }, false),
  googleLogin: (credential) =>
    request('/auth/google', { method: 'POST', body: { credential } }, false),
  refresh: () => refreshAccessToken(),
  logout: () => request('/auth/logout', { method: 'POST' }, false),
  me: () => request('/auth/me'),
};

export const profileApi = {
  get: () => request('/profile'),
  update: (payload) => request('/profile', { method: 'PATCH', body: payload }),
};

export const tasksApi = {
  list: () => request('/tasks'),
  create: (payload) => request('/tasks', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/tasks/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
};

export const plansApi = {
  listAll: () => request('/plans'),
  addTask: (dateKey, taskId) =>
    request(`/plans/${dateKey}/tasks`, { method: 'POST', body: { taskId } }),
  toggleTask: (dateKey, taskId, completed) =>
    request(`/plans/${dateKey}/tasks/${taskId}`, {
      method: 'PATCH',
      body: { completed },
    }),
  removeTask: (dateKey, taskId) =>
    request(`/plans/${dateKey}/tasks/${taskId}`, { method: 'DELETE' }),
};

export const sessionsApi = {
  list: () => request('/sessions'),
  create: (payload) => request('/sessions', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/sessions/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => request(`/sessions/${id}`, { method: 'DELETE' }),
};
