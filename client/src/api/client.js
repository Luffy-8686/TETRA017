import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const API = axios.create({
  baseURL: API_URL,
  timeout: 120000,
});

// Session
export const createSession = async () => (await API.post('/upload/session')).data;

// Uploads
export const uploadInvoices = async (sessionId, files, onProgress) => {
  const fd = new FormData();
  files.forEach(f => fd.append('invoices', f));
  const { data } = await API.post(`/upload/invoices?session_id=${sessionId}`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress,
  });
  return data;
};

export const uploadLedger = async (sessionId, file) => {
  const fd = new FormData();
  fd.append('ledger', file);
  return (await API.post(`/upload/ledger?session_id=${sessionId}`, fd)).data;
};

export const uploadVendors = async (sessionId, file) => {
  const fd = new FormData();
  fd.append('vendors', file);
  return (await API.post(`/upload/vendors?session_id=${sessionId}`, fd)).data;
};

// Processing
export const processSession = async (sessionId) =>
  (await API.post(`/sessions/process?session_id=${sessionId}`)).data;

// Results
export const getExceptions = async (sessionId, filters = {}) => {
  const params = { session_id: sessionId, ...filters };
  return (await API.get('/results/exceptions', { params })).data;
};

export const getException = async (id) =>
  (await API.get(`/results/exceptions/${id}`)).data;

export const updateExceptionStatus = async (id, status, review_note = '') =>
  (await API.patch(`/results/exceptions/${id}/status`, { status, review_note })).data;

export const getStats = async (sessionId) =>
  (await API.get('/results/stats', { params: { session_id: sessionId } })).data;

export const getAuditLog = async (sessionId, filters = {}) =>
  (await API.get('/results/audit-log', { params: { session_id: sessionId, ...filters } })).data;

export const getInvoices = async (sessionId) =>
  (await API.get('/results/invoices', { params: { session_id: sessionId } })).data;

export const getSessions = async () =>
  (await API.get('/sessions')).data;

// Vendor Profiles
export const getVendorProfiles = async (sessionId) =>
  (await API.get('/vendors/profiles', { params: { session_id: sessionId } })).data;

export const computeVendorProfiles = async (sessionId) =>
  (await API.post(`/vendors/compute?session_id=${sessionId}`)).data;

export const getAllTimeVendors = async () =>
  (await API.get('/vendors/all-time')).data;

// File preview URL
export const getPreviewUrl = (invoiceId) =>
  `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/upload/preview/${invoiceId}`;

export default API;
