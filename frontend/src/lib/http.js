import axios from 'axios';

// Login cookie (httpOnly) browser khud bhejta hai, withCredentials usi ke liye hai.
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  withCredentials: true,
});

// Session khatam ho to login page par wapas (login ki apni requests ko chhor kar)
http.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.startsWith('/auth/')) {
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(err);
  }
);

// Backend ka error code (jaise NICHE_NOT_ALLOWED_FOR_COUNTRY) nikalo
export function errorCode(err) {
  if (err.response?.data?.error) return err.response.data.error;
  if (err.response?.status === 429) return 'RATE_LIMITED';
  return 'NETWORK';
}
