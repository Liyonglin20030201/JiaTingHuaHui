import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response) {
      if (error.response.status === 401) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile')
}

export const flowerApi = {
  getAll: () => api.get('/flowers'),
  getById: (id) => api.get(`/flowers/${id}`),
  create: (data) => api.post('/flowers', data, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
  update: (id, data) => api.put(`/flowers/${id}`, data, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
  delete: (id) => api.delete(`/flowers/${id}`)
}

export const taskApi = {
  getAll: (params) => api.get('/tasks', { params }),
  getById: (id) => api.get(`/tasks/${id}`),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  complete: (id, data) => api.post(`/tasks/${id}/complete`, data),
  delete: (id) => api.delete(`/tasks/${id}`)
}

export const sensorApi = {
  getLatest: () => api.get('/sensors/latest'),
  getHistory: (params) => api.get('/sensors/history', { params }),
  add: (data) => api.post('/sensors', data),
  generateMock: (params) => api.post('/sensors/mock', null, { params })
}

export const statsApi = {
  getMonthlyCompletion: (params) => api.get('/stats/monthly-completion', { params }),
  getTaskDistribution: () => api.get('/stats/task-distribution'),
  getOverview: () => api.get('/stats/overview'),
  getFlowerStatusDistribution: () => api.get('/stats/flower-status-distribution'),
  getTodayPendingTasks: () => api.get('/stats/today-tasks')
}

export const exportApi = {
  exportFlowers: () => api.get('/export/flowers', {
    responseType: 'blob'
  }),
  exportTasks: (params) => api.get('/export/tasks', {
    params,
    responseType: 'blob'
  })
}

export default api
