import axios from 'axios';

const TOKEN_KEY = 'autolux_token';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 25000,
});

let refreshing = null;

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || null;
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const cartToken = localStorage.getItem('autolux_cart');
  if (cartToken) config.headers['x-cart-token'] = cartToken;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const code = error.response?.data?.error?.code;
    const url = original?.url || '';

    if (status === 401 && !original?._retry && !url.includes('/auth/login') && !url.includes('/auth/refresh') && !url.includes('/auth/register')) {
      original._retry = true;
      try {
        refreshing = refreshing || axios.post(
          `${api.defaults.baseURL}/auth/refresh`,
          {},
          { withCredentials: true },
        );
        const res = await refreshing;
        refreshing = null;
        const token = res.data?.data?.accessToken;
        if (token) {
          setToken(token);
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        }
      } catch {
        refreshing = null;
        setToken(null);
        window.dispatchEvent(new CustomEvent('autolux:session-expired'));
      }
    }

    if (code === 'TOKEN_EXPIRED') {
      window.dispatchEvent(new CustomEvent('autolux:session-expired'));
    }
    return Promise.reject(error);
  },
);

export function apiError(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data?.error;
  if (data?.details?.length) return data.details.map((d) => d.message).join(' · ');
  return data?.message || err?.message || fallback;
}

export const authApi = {
  googleUrl: api.getUri({ url: '/auth/google' }),
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  refresh: () => api.post('/auth/refresh'),
  forgot: (email) => api.post('/auth/forgot-password', { email }),
  reset: (token, password) => api.post('/auth/reset-password', { token, password }),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  resend: () => api.post('/auth/resend-verification'),
  updateProfile: (payload) => api.patch('/auth/profile', payload),
  changePassword: (payload) => api.post('/auth/change-password', payload),
  mfaSetup: () => api.post('/auth/mfa/setup'),
  mfaEnable: (code) => api.post('/auth/mfa/enable', { code }),
  mfaDisable: (payload) => api.post('/auth/mfa/disable', payload),
  mfaVerify: (ticket, code) => api.post('/auth/mfa/verify', { ticket, code }),
  providers: () => api.get('/auth/providers'),
};

export const setupApi = {
  status: () => api.get('/setup/status'),
  createSuperAdmin: (payload, code) => api.post('/setup/super-admin', payload, {
    headers: code ? { 'X-Setup-Token': code } : {},
  }),
};

export const publicApi = {
  settings: () => api.get('/settings/public'),
  stats: () => api.get('/stats/public'),
  health: () => api.get('/health'),
  vehicles: (params) => api.get('/vehicles', { params }),
  vehicleFilters: () => api.get('/vehicles/filters'),
  vehicle: (slug) => api.get(`/vehicles/${slug}`),
  availability: (id, params) => api.get(`/vehicles/${id}/availability`, { params }),
  branches: () => api.get('/branches'),
  branch: (slug) => api.get(`/branches/${slug}`),
  products: (params) => api.get('/products', { params }),
  categories: () => api.get('/products/categories'),
  product: (slug) => api.get(`/products/${slug}`),
  contact: (payload) => api.post('/contact', payload),
  salesListings: (params) => api.get('/sales/listings', { params }),
  salesEnquiry: (payload) => api.post('/sales/enquiries', payload),
  paymentStatus: (ref) => api.get(`/payments/status/${ref}`),
  syncPayment: (ref) => api.post(`/payments/${ref}/sync`),
};

export default api;
