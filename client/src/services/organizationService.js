import api from './api';

export const organizationService = {
  getMyOrganization: () => api.get('/organizations/me').then((r) => r.data),
  updateMyOrganization: (payload) => api.put('/organizations/me', payload).then((r) => r.data),
  uploadLogo: (file) => {
    const formData = new FormData();
    formData.append('logo', file);
    return api
      .post('/organizations/me/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  requestVerification: ({ registrationNumber, supportingNotes, files = [] }) => {
    const formData = new FormData();
    formData.append('registrationNumber', registrationNumber || '');
    formData.append('supportingNotes', supportingNotes || '');
    files.forEach((f) => formData.append('documents', f));
    return api
      .post('/organizations/me/verification-request', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  listOrganizations: (params) => api.get('/organizations', { params }).then((r) => r.data),
  getOrganizationById: (id) => api.get(`/organizations/${id}`).then((r) => r.data),
  getMyShortlist: () => api.get('/organizations/shortlist').then((r) => r.data),
  toggleShortlistStudent: (studentUserId, note = '') =>
    api.post(`/organizations/shortlist/${studentUserId}`, { note }).then((r) => r.data),
  inviteShortlistedStudent: (studentUserId, payload) =>
    api.post(`/organizations/shortlist/${studentUserId}/invite`, payload).then((r) => r.data),
  getDashboard: () => api.get('/analytics/organization').then((r) => r.data),
};
