const base = import.meta.env.VITE_API_URL || '';
let token = localStorage.getItem('token') || '';
export const setToken = (t) => { token = t; t ? localStorage.setItem('token', t) : localStorage.removeItem('token'); };
async function req(path, options = {}) {
  const res = await fetch(base + path, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
export const api = {
  login: (email, password) => req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => req('/api/auth/me'),
  summary: () => req('/api/dashboard/summary'),
  projects: () => req('/api/projects'),
  createProject: (title, description) => req('/api/projects', { method: 'POST', body: JSON.stringify({ title, description }) }),
  tasks: () => req('/api/tasks'),
  createTask: (projectId, title) => req('/api/tasks', { method: 'POST', body: JSON.stringify({ projectId, title }) }),
  updateTask: (id, status) => req(`/api/tasks/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),
  sprints: () => req('/api/sprints'),
  reviews: () => req('/api/reviews'),
  createReview: (projectId, comment, rating) => req('/api/reviews', { method: 'POST', body: JSON.stringify({ projectId, comment, rating, status: 'completed' }) }),
};
