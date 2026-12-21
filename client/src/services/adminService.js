import api from './api';

export const adminService = {
  getOverview: () => api.get('/admin/overview').then((r) => r.data),
  getAnalytics: () => api.get('/analytics/admin').then((r) => r.data),
  listUsers: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  getUserDetail: (id) => api.get(`/admin/users/${id}`).then((r) => r.data),
  suspendUser: (id, reason) =>
    api.patch(`/admin/users/${id}/suspend`, { reason }).then((r) => r.data),
  reactivateUser: (id) => api.patch(`/admin/users/${id}/reactivate`).then((r) => r.data),
  listOrganizations: (params) => api.get('/admin/organizations', { params }).then((r) => r.data),
  listVerifications: (params) => api.get('/admin/verifications', { params }).then((r) => r.data),
  reviewVerification: (id, payload) =>
    api.patch(`/admin/verifications/${id}`, payload).then((r) => r.data),
  listProjects: (params) => api.get('/admin/projects', { params }).then((r) => r.data),
  moderateProject: (id, payload) =>
    api.patch(`/admin/projects/${id}/moderation`, payload).then((r) => r.data),
  listReports: (params) => api.get('/admin/reports', { params }).then((r) => r.data),
  handleReport: (id, payload) => api.patch(`/admin/reports/${id}`, payload).then((r) => r.data),
  getLogs: (params) => api.get('/admin/logs', { params }).then((r) => r.data),
};

export const notificationService = {
  getNotifications: (params) => api.get('/notifications', { params }).then((r) => r.data),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllAsRead: () => api.patch('/notifications/read-all').then((r) => r.data),
  deleteNotification: (id) => api.delete(`/notifications/${id}`).then((r) => r.data),
};
