import api from './api';

export const studentService = {
  getMyProfile: () => api.get('/students/me').then((r) => r.data),
  updateMyProfile: (payload) => api.put('/students/me', payload).then((r) => r.data),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return api
      .post('/students/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  listStudents: (params) => api.get('/students', { params }).then((r) => r.data),
  getStudentById: (id) => api.get(`/students/${id}`).then((r) => r.data),
  getPublicPortfolio: (slug) => api.get(`/students/portfolio/${slug}`).then((r) => r.data),
  getLeaderboard: () => api.get('/students/leaderboard').then((r) => r.data),
  getDashboard: () => api.get('/analytics/student').then((r) => r.data),
};
