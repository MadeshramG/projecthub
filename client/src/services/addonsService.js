import api from './api';

export const addonsService = {
  // Discussions (Project Q&A & Workspace Chat)
  getProjectQA: (projectId) => api.get(`/discussions/project/${projectId}`).then((r) => r.data),
  postProjectQA: (projectId, payload) =>
    api.post(`/discussions/project/${projectId}`, payload).then((r) => r.data),
  togglePinMessage: (id) => api.patch(`/discussions/${id}/pin`).then((r) => r.data),
  deleteMessage: (id) => api.delete(`/discussions/${id}`).then((r) => r.data),
  getWorkspaceChat: (workspaceId) =>
    api.get(`/discussions/workspace/${workspaceId}`).then((r) => r.data),
  postWorkspaceChat: (workspaceId, content) =>
    api.post(`/discussions/workspace/${workspaceId}`, { content }).then((r) => r.data),

  // Certificates
  getMyCertificates: () => api.get('/certificates/mine').then((r) => r.data),
  verifyCertificate: (code) =>
    api.get(`/certificates/verify/${encodeURIComponent(code)}`).then((r) => r.data),

  // Global Search & Saved Filter Presets
  globalSearch: (q) => api.get('/search', { params: { q } }).then((r) => r.data),
  listSavedSearches: () => api.get('/search/saved').then((r) => r.data),
  createSavedSearch: (payload) => api.post('/search/saved', payload).then((r) => r.data),
  deleteSavedSearch: (id) => api.delete(`/search/saved/${id}`).then((r) => r.data),
};
