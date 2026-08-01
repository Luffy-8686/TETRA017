import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000, // 2 min for LLM calls
});

api.interceptors.response.use(
  res => res.data,
  err => {
    const msg = err.response?.data?.error || err.message || 'Request failed';
    return Promise.reject(new Error(msg));
  }
);

// Session
export const createSession = () => api.post('/upload/session');

// Uploads
export const uploadInvoices = (sessionId, files, onProgress) => {
  const form = new FormData();
  files.forEach(f => form.append('invoices', f));
  return api.post(`/upload/invoices?session_id=${sessionId}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress,
    timeout: 300000, // 5 min for bulk upload + extraction
  });
};

export const uploadLedger = (sessionId, file) => {
  const form = new FormData();
  form.append('ledger', file);
  return api.post(`/upload/ledger?session_id=${sessionId}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const uploadVendors = (sessionId, file) => {
  const form = new FormData();
  form.append('vendors', file);
  return api.post(`/upload/vendors?session_id=${sessionId}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// Processing
export const processSession = (sessionId) =>
  api.post(`/sessions/process?session_id=${sessionId}`, {}, { timeout: 120000 });

// Results
export const getExceptions = (sessionId, filters = {}) => {
  const params = new URLSearchParams({ session_id: sessionId, ...filters });
  return api.get(`/results/exceptions?${params}`);
};

export const getException = (id) => api.get(`/results/exceptions/${id}`);

export const getAuditLog = (sessionId, filters = {}) => {
  const params = new URLSearchParams({ session_id: sessionId, ...filters });
  return api.get(`/results/audit-log?${params}`);
};

export const getStats = (sessionId) =>
  api.get(`/results/stats?session_id=${sessionId}`);

export const getInvoices = (sessionId) =>
  api.get(`/results/invoices?session_id=${sessionId}`);

export const getSessions = () => api.get('/sessions');

export const getPreviewUrl = (invoiceId) => `/api/upload/preview/${invoiceId}`;

export default api;
