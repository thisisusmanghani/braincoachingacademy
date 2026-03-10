import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });

export const studentsAPI = {
  getAll: (params) => api.get('/students', { params }),
  getOne: (id) => api.get(`/students/${id}`),
  create: (data) => api.post('/students', data),
  update: (id, data) => api.put(`/students/${id}`, data),
  delete: (id) => api.delete(`/students/${id}`),
  statsByClass: () => api.get('/students/stats/by-class'),
};

export const staffAPI = {
  getAll: (params) => api.get('/staff', { params }),
  getOne: (id) => api.get(`/staff/${id}`),
  create: (data) => api.post('/staff', data),
  update: (id, data) => api.put(`/staff/${id}`, data),
  delete: (id) => api.delete(`/staff/${id}`),
};

export const feesAPI = {
  getVouchers: (params) => api.get('/fees/vouchers', { params }),
  getVoucher: (vno) => api.get(`/fees/vouchers/${vno}`),
  generateVoucher: (data) => api.post('/fees/vouchers/generate', data),
  generateBulk: (data) => api.post('/fees/vouchers/generate-bulk', data),
  collectFee: (data) => api.post('/fees/collect', data),
  getSummary: (params) => api.get('/fees/summary', { params }),
  getCollections: (params) => api.get('/fees/collections', { params }),
};

export const resultsAPI = {
  getAll: (params) => api.get('/results', { params }),
  getCard: (studentId, params) => api.get(`/results/card/${studentId}`, { params }),
  create: (data) => api.post('/results', data),
  bulkCreate: (data) => api.post('/results/bulk', data),
  update: (id, data) => api.put(`/results/${id}`, data),
  delete: (id) => api.delete(`/results/${id}`),
};

export const attendanceAPI = {
  getStudents: (params) => api.get('/attendance/students', { params }),
  markStudents: (data) => api.post('/attendance/students', data),
  getStudentSummary: (id, params) => api.get(`/attendance/students/summary/${id}`, { params }),
  getStaff: (params) => api.get('/attendance/staff', { params }),
  markStaff: (data) => api.post('/attendance/staff', data),
  biometricSync: (data) => api.post('/attendance/biometric', data),
};

export const accountsAPI = {
  getIncome: (params) => api.get('/accounts/income', { params }),
  addIncome: (data) => api.post('/accounts/income', data),
  updateIncome: (id, data) => api.put(`/accounts/income/${id}`, data),
  deleteIncome: (id) => api.delete(`/accounts/income/${id}`),
  getExpenses: (params) => api.get('/accounts/expenses', { params }),
  addExpense: (data) => api.post('/accounts/expenses', data),
  updateExpense: (id, data) => api.put(`/accounts/expenses/${id}`, data),
  deleteExpense: (id) => api.delete(`/accounts/expenses/${id}`),
  getSummary: (params) => api.get('/accounts/summary', { params }),
  getTrend: () => api.get('/accounts/trend'),
};

export const classesAPI = {
  getAll: () => api.get('/classes'),
  create: (data) => api.post('/classes', data),
  update: (id, data) => api.put(`/classes/${id}`, data),
  delete: (id) => api.delete(`/classes/${id}`),
};

export const dashboardAPI = {
  get: () => api.get('/dashboard'),
};

export default api;
