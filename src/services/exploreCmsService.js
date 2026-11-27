import api from './api';

export const exploreCmsService = {
  getPublicExploreCms: () =>
    api.get('/public/explore-cms').then((r) => r.data?.data ?? r.data),

  getAdminExploreCms: () =>
    api.get('/admin/explore-cms').then((r) => r.data?.data ?? r.data),

  updateSiteConfig: (payload) =>
    api.put('/admin/explore-cms/site-config', payload).then((r) => r.data),

  updateSpotlight: (payload) =>
    api.put('/admin/explore-cms/spotlight', payload).then((r) => r.data),

  createStory: (payload) =>
    api.post('/admin/explore-cms/stories', payload).then((r) => r.data),

  updateStory: (id, payload) =>
    api.put(`/admin/explore-cms/stories/${id}`, payload).then((r) => r.data),

  activateStory: (id) =>
    api.patch(`/admin/explore-cms/stories/${id}/activate`).then((r) => r.data),

  deleteStory: (id) =>
    api.delete(`/admin/explore-cms/stories/${id}`).then((r) => r.data),

  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post('/admin/explore-cms/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data?.data ?? r.data);
  },
};
