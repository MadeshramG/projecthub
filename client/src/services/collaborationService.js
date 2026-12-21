import api from './api';

export const collaborationService = {
  // Applications
  applyToProject: (payload) => api.post('/applications', payload).then((r) => r.data),
  getMyApplications: (params) => api.get('/applications/mine', { params }).then((r) => r.data),
  withdrawApplication: (id) => api.patch(`/applications/${id}/withdraw`).then((r) => r.data),
  getOwnerApplications: (params) =>
    api.get('/applications/owner/all', { params }).then((r) => r.data),
  getProjectApplications: (projectId, params) =>
    api.get(`/applications/project/${projectId}`, { params }).then((r) => r.data),
  reviewApplication: (id, payload) =>
    api.patch(`/applications/${id}/status`, payload).then((r) => r.data),
  scheduleInterview: (id, payload) =>
    api.patch(`/applications/${id}/interview`, payload).then((r) => r.data),

  // Teams
  createTeam: (payload) => api.post('/teams', payload).then((r) => r.data),
  listTeams: (params) => api.get('/teams', { params }).then((r) => r.data),
  getMyTeams: () => api.get('/teams/mine').then((r) => r.data),
  getTeamById: (id) => api.get(`/teams/${id}`).then((r) => r.data),
  updateTeam: (id, payload) => api.put(`/teams/${id}`, payload).then((r) => r.data),
  assignMemberRole: (teamId, memberId, role) =>
    api.patch(`/teams/${teamId}/members/${memberId}/role`, { role }).then((r) => r.data),
  removeMember: (teamId, memberId) =>
    api.delete(`/teams/${teamId}/members/${memberId}`).then((r) => r.data),
  leaveTeam: (teamId) => api.delete(`/teams/${teamId}/leave`).then((r) => r.data),
  deleteTeam: (teamId) => api.delete(`/teams/${teamId}`).then((r) => r.data),

  // Invitations
  sendInvitation: (payload) => api.post('/invitations', payload).then((r) => r.data),
  getMyInvitations: () => api.get('/invitations/mine').then((r) => r.data),
  respondInvitation: (id, decision) =>
    api.patch(`/invitations/${id}/respond`, { decision }).then((r) => r.data),
};
