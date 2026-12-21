import api from './api';

export const workspaceService = {
  getMyWorkspaces: () => api.get('/workspaces/mine').then((r) => r.data),
  getWorkspaceDetail: (idOrProjectId) =>
    api.get(`/workspaces/${idOrProjectId}`).then((r) => r.data),
  updateWorkspace: (id, payload) => api.patch(`/workspaces/${id}`, payload).then((r) => r.data),
  addUpdate: (id, content) =>
    api.post(`/workspaces/${id}/updates`, { content }).then((r) => r.data),
  uploadAttachment: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post(`/workspaces/${id}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  // Milestones
  createMilestone: (payload) => api.post('/milestones', payload).then((r) => r.data),
  updateMilestone: (id, payload) => api.put(`/milestones/${id}`, payload).then((r) => r.data),
  deleteMilestone: (id) => api.delete(`/milestones/${id}`).then((r) => r.data),
  submitMilestone: (id, { submissionNotes, files = [] }) => {
    const formData = new FormData();
    formData.append('submissionNotes', submissionNotes || '');
    files.forEach((f) => formData.append('attachments', f));
    return api
      .post(`/milestones/${id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  reviewMilestone: (id, payload) =>
    api.patch(`/milestones/${id}/review`, payload).then((r) => r.data),

  // Tasks
  createTask: (payload) => api.post('/tasks', payload).then((r) => r.data),
  updateTask: (id, payload) => api.patch(`/tasks/${id}`, payload).then((r) => r.data),
  deleteTask: (id) => api.delete(`/tasks/${id}`).then((r) => r.data),

  // Submissions
  createSubmission: ({
    projectId,
    summary,
    githubRepoUrl,
    liveUrl,
    documentationUrl,
    completionNotes,
    screenshots = [],
    supportingFiles = [],
  }) => {
    const formData = new FormData();
    formData.append('projectId', projectId);
    formData.append('summary', summary);
    formData.append('githubRepoUrl', githubRepoUrl);
    if (liveUrl) formData.append('liveUrl', liveUrl);
    if (documentationUrl) formData.append('documentationUrl', documentationUrl);
    if (completionNotes) formData.append('completionNotes', completionNotes);
    screenshots.forEach((f) => formData.append('screenshots', f));
    supportingFiles.forEach((f) => formData.append('supportingFiles', f));
    return api
      .post('/submissions', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  reviewSubmission: (id, payload) =>
    api.patch(`/submissions/${id}/review`, payload).then((r) => r.data),

  // Reviews & Reports
  createReview: (payload) => api.post('/reviews', payload).then((r) => r.data),
  createReport: (payload) => api.post('/reports', payload).then((r) => r.data),
};
