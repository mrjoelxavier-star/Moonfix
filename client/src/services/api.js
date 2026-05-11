import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('moonfix_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Public API methods (no auth required)
export const publicApi = {
  getStats: () => api.get('/public/stats'),
  checkPhone: (phone) => api.get(`/public/check-phone?phone=${encodeURIComponent(phone)}`),
  getCustomer: (phone) => api.get(`/public/customer/${phone}`),
  createBooking: (data) => api.post('/public/bookings', data)
}

// Customer API
export const customerApi = {
  lookup: (phone) => api.get(`/customers/lookup?phone=${encodeURIComponent(phone)}`),
  getById: (id) => api.get(`/customers/${id}`),
  getTimeline: (id) => api.get(`/customers/${id}/timeline`),
  update: (id, data) => api.patch(`/customers/${id}`, data),
  create: (data) => api.post('/customers', data)
}

// Auth API
export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me')
}

// Bookings API
export const bookingsApi = {
  getAll: () => api.get('/bookings'),
  getById: (id) => api.get(`/bookings/${id}`),
  getByPhone: (phone) => api.get(`/bookings/phone/${phone}`),
  getTimeline: (id) => api.get(`/bookings/${id}/timeline`),
  update: (id, data) => api.patch(`/bookings/${id}`, data),
  assign: (id, technicianId) => api.post(`/bookings/${id}/assign`, { technicianId }),
  updateStatus: (id, data) => api.patch(`/bookings/${id}/status`, data)
}

// Technicians API
export const techniciansApi = {
  getAll: () => api.get('/technicians'),
  getById: (id) => api.get(`/technicians/${id}`),
  getAvailable: () => api.get('/technicians/available'),
  recommend: (params) => api.get(`/technicians/recommend?service_type=${params?.service_type || ''}&zone=${params?.zone || ''}&priority=${params?.priority || ''}`),
  getSla: () => api.get('/technicians/sla'),
  getSlaStatus: (bookingId) => api.get(`/technicians/sla/${bookingId}`),
  updateStatus: (id, status) => api.patch(`/technicians/${id}/status`, { status }),
  updateLocation: (id, data) => api.patch(`/technicians/${id}/location`, data)
}

// Inventory API
export const inventoryApi = {
  getAll: () => api.get('/inventory'),
  getById: (id) => api.get(`/inventory/${id}`),
  getLowStock: () => api.get('/inventory/low-stock'),
  reserve: (data) => api.post('/inventory/reserve', data),
  adjustStock: (id, data) => api.patch(`/inventory/${id}/adjust`, data)
}

// Wallet API
export const walletApi = {
  getTechnicianWallet: (id) => api.get(`/wallet/technician/${id}`),
  getAllWallets: () => api.get('/wallet/all'),
  createCollection: (data) => api.post('/wallet/collect', data),
  settleAmount: (id, data) => api.post(`/wallet/${id}/settle`, data),
  getPending: () => api.get('/wallet/pending')
}

// Analytics API
export const analyticsApi = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getBranchPerformance: (branchId) => api.get(`/analytics/branch/${branchId}`),
  getTechnicianPerformance: (techId) => api.get(`/analytics/technician/${techId}`),
  getRevenueAnalytics: (params) => api.get(`/analytics/revenue?${new URLSearchParams(params)}`),
  getSlaAnalytics: () => api.get('/analytics/sla'),
  getCustomerInsights: () => api.get('/analytics/customers')
}

export default api