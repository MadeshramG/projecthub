import api from './api';

export const projectService = {
  getPublicStats: () => api.get('/projects/stats/public').then((r) => r.data),
  getProjects: (params) => api.get('/projects', { params }).then((r) => r.data),
  getProjectById: (id) => api.get(`/projects/${id}`).then((r) => r.data),
  getMyProjects: (params) => api.get('/projects/mine', { params }).then((r) => r.data),
  getBookmarkedProjects: () => api.get('/projects/bookmarks').then((r) => r.data),
  getRecommendedProjects: () => api.get('/projects/recommendations/for-me').then((r) => r.data),
  createProject: (payload) => api.post('/projects', payload).then((r) => r.data),
  updateProject: (id, payload) => api.put(`/projects/${id}`, payload).then((r) => r.data),
  updateProjectStatus: (id, status) =>
    api.patch(`/projects/${id}/status`, { status }).then((r) => r.data),
  deleteProject: (id) => api.delete(`/projects/${id}`).then((r) => r.data),
  uploadBanner: (id, file) => {
    const formData = new FormData();
    formData.append('banner', file);
    return api
      .post(`/projects/${id}/banner`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  toggleBookmark: (id) => api.post(`/projects/${id}/bookmark`).then((r) => r.data),
};
