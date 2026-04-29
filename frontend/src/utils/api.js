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

export const pestDiseaseApi = {
  getAll: (params) => api.get('/pest-diseases', { params }),
  getById: (id) => api.get(`/pest-diseases/${id}`),
  identify: (data) => api.post('/pest-diseases/identify', data, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
  update: (id, data) => api.put(`/pest-diseases/${id}`, data),
  delete: (id) => api.delete(`/pest-diseases/${id}`),
  getStatistics: () => api.get('/pest-diseases/stats')
}

export const wateringApi = {
  getAll: (params) => api.get('/watering', { params }),
  getPending: () => api.get('/watering/pending'),
  getById: (id) => api.get(`/watering/${id}`),
  getHistory: (params) => api.get('/watering/history', { params }),
  getStatistics: () => api.get('/watering/stats'),
  addSoilData: (data) => api.post('/watering/soil-data', data),
  execute: (id, data) => api.post(`/watering/${id}/execute`, data),
  ignore: (id) => api.post(`/watering/${id}/ignore`)
}

export const growthLogApi = {
  getAll: (params) => api.get('/growth-logs', { params }),
  getById: (id) => api.get(`/growth-logs/${id}`),
  getTrend: (params) => api.get('/growth-logs/trend', { params }),
  getSummary: (params) => api.get('/growth-logs/summary', { params }),
  create: (data) => api.post('/growth-logs', data, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
  update: (id, data) => api.put(`/growth-logs/${id}`, data, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
  delete: (id) => api.delete(`/growth-logs/${id}`)
}

export const locationApi = {
  getAll: () => api.get('/locations'),
  getById: (id) => api.get(`/locations/${id}`),
  getAnalysis: () => api.get('/locations/analysis'),
  getMoveHistory: (params) => api.get('/locations/move-history', { params }),
  create: (data) => api.post('/locations', data),
  update: (id, data) => api.put(`/locations/${id}`, data),
  delete: (id) => api.delete(`/locations/${id}`),
  moveFlower: (data) => api.post('/locations/move', data)
}

export const potApi = {
  getAll: (params) => api.get('/pots', { params }),
  getById: (id) => api.get(`/pots/${id}`),
  getStats: () => api.get('/pots/stats'),
  create: (data) => api.post('/pots', data),
  update: (id, data) => api.put(`/pots/${id}`, data),
  delete: (id) => api.delete(`/pots/${id}`)
}

export default api
