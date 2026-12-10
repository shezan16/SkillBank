import axios from 'axios'

const TOKEN_KEY = 'skillbank_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

const api = axios.create({
  // Empty string = same origin (Vite dev proxy or a reverse proxy).
  // In production set VITE_API_URL to the backend origin, without a trailing slash.
  baseURL: (import.meta.env.VITE_API_URL || '').replace(/\/+$/, ''),
  timeout: 20000,
})

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.startsWith('/login')) {
      tokenStore.clear()
      window.dispatchEvent(new Event('skillbank:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export function errorMessage(error) {
  const data = error?.response?.data
  if (data?.fieldErrors) {
    const first = Object.entries(data.fieldErrors)[0]
    if (first) return `${first[1]}`
  }
  if (data?.message) return data.message
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the backend running?'
  return error?.message || 'Something went wrong'
}

export const authApi = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  me: () => api.get('/api/auth/me'),
  forgot: (data) => api.post('/api/auth/forgot-password', data),
  reset: (data) => api.post('/api/auth/reset-password', data),
  logout: () => api.post('/api/auth/logout'),
}

export const profileApi = {
  me: () => api.get('/api/profile/me'),
  update: (data) => api.put('/api/profile/me', data),
  get: (userId) => api.get(`/api/profiles/${userId}`),
  addSkill: (data) => api.post('/api/profile/skills', data),
  removeSkill: (skillId, type) => api.delete('/api/profile/skills', { params: { skillId, type } }),
  skills: (q = '') => api.get('/api/skills', { params: { q } }),
}

export const postApi = {
  feed: (page = 0, size = 10) => api.get('/api/posts/feed', { params: { page, size } }),
  saved: (page = 0, size = 10) => api.get('/api/posts/saved', { params: { page, size } }),
  byUser: (userId, page = 0, size = 10) => api.get(`/api/posts/user/${userId}`, { params: { page, size } }),
  get: (id) => api.get(`/api/posts/${id}`),
  create: (data) => api.post('/api/posts', data),
  update: (id, data) => api.put(`/api/posts/${id}`, data),
  remove: (id) => api.delete(`/api/posts/${id}`),
  like: (id) => api.post(`/api/posts/${id}/like`),
  comments: (id) => api.get(`/api/posts/${id}/comments`),
  addComment: (id, data) => api.post(`/api/posts/${id}/comments`, data),
  updateComment: (commentId, data) => api.put(`/api/posts/comments/${commentId}`, data),
  removeComment: (commentId) => api.delete(`/api/posts/comments/${commentId}`),
  save: (id) => api.post(`/api/posts/${id}/save`),
  unsave: (id) => api.delete(`/api/posts/${id}/save`),
  search: (q, page = 0) => api.get('/api/posts/search', { params: { q, page } }),
}

export const networkApi = {
  overview: () => api.get('/api/network'),
  request: (userId) => api.post(`/api/network/requests/${userId}`),
  accept: (id) => api.post(`/api/network/requests/${id}/accept`),
  reject: (id) => api.post(`/api/network/requests/${id}/reject`),
  cancel: (id) => api.delete(`/api/network/requests/${id}`),
  remove: (id) => api.delete(`/api/network/connections/${id}`),
  follow: (userId) => api.post(`/api/network/follow/${userId}`),
  unfollow: (userId) => api.delete(`/api/network/follow/${userId}`),
}

export const exchangeApi = {
  overview: () => api.get('/api/exchanges'),
  create: (data) => api.post('/api/exchanges', data),
  setStatus: (id, status) => api.patch(`/api/exchanges/${id}/status`, { status }),
  review: (id, data) => api.post(`/api/exchanges/${id}/review`, data),
}

export const communityApi = {
  list: (params) => api.get('/api/communities', { params }),
  get: (id) => api.get(`/api/communities/${id}`),
  create: (data) => api.post('/api/communities', data),
  update: (id, data) => api.put(`/api/communities/${id}`, data),
  remove: (id) => api.delete(`/api/communities/${id}`),
  join: (id) => api.post(`/api/communities/${id}/join`),
  leave: (id) => api.delete(`/api/communities/${id}/join`),
  post: (id, content) => api.post(`/api/communities/${id}/posts`, { content }),
  removePost: (postId) => api.delete(`/api/communities/posts/${postId}`),
  setRole: (id, userId, role) => api.patch(`/api/communities/${id}/members/${userId}`, { role }),
  removeMember: (id, userId) => api.delete(`/api/communities/${id}/members/${userId}`),
}

export const projectApi = {
  list: (params) => api.get('/api/projects', { params }),
  mine: (params) => api.get('/api/projects/mine', { params }),
  get: (id) => api.get(`/api/projects/${id}`),
  create: (data) => api.post('/api/projects', data),
  remove: (id) => api.delete(`/api/projects/${id}`),
  setStatus: (id, status) => api.patch(`/api/projects/${id}/status`, { status }),
  apply: (id, message) => api.post(`/api/projects/${id}/apply`, { message }),
  decide: (id, applicationId, accept) =>
    api.post(`/api/projects/${id}/applications/${applicationId}/${accept ? 'accept' : 'reject'}`),
  removeMember: (id, userId) => api.delete(`/api/projects/${id}/members/${userId}`),
}

export const messageApi = {
  conversations: () => api.get('/api/messages/conversations'),
  start: (userId) => api.post('/api/messages/conversations', { userId }),
  view: (id, page = 0, size = 50) => api.get(`/api/messages/conversations/${id}`, { params: { page, size } }),
  send: (id, content) => api.post(`/api/messages/conversations/${id}/messages`, { content }),
  read: (id) => api.post(`/api/messages/conversations/${id}/read`),
}

export const notificationApi = {
  list: (page = 0, size = 20) => api.get('/api/notifications', { params: { page, size } }),
  unreadCount: () => api.get('/api/notifications/unread-count'),
  read: (id) => api.post(`/api/notifications/${id}/read`),
  readAll: () => api.post('/api/notifications/read-all'),
}

export const searchApi = {
  students: (params) => api.get('/api/search/students', { params }),
  posts: (params) => api.get('/api/search/posts', { params }),
  communities: (params) => api.get('/api/search/communities', { params }),
  projects: (params) => api.get('/api/search/projects', { params }),
  global: (q) => api.get('/api/search/students', { params: { q, size: 5 } }),
}

export const adminApi = {
  stats: () => api.get('/api/admin/stats'),
  students: (params) => api.get('/api/admin/students', { params }),
  setStatus: (id, status, reason) => api.patch(`/api/admin/students/${id}/status`, { status, reason }),
  posts: (params) => api.get('/api/admin/posts', { params }),
  removePost: (id) => api.delete(`/api/admin/posts/${id}`),
  communities: (params) => api.get('/api/admin/communities', { params }),
  removeCommunity: (id) => api.delete(`/api/admin/communities/${id}`),
  reports: (params) => api.get('/api/admin/reports', { params }),
  resolveReport: (id, status) => api.patch(`/api/admin/reports/${id}`, { status }),
}

export const reportApi = {
  create: (data) => api.post('/api/reports', data),
}

export const uploadApi = {
  image: (file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/api/files/upload', form)
  },
}

export default api
