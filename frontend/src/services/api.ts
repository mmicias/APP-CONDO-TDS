import axios, { InternalAxiosRequestConfig } from 'axios';

import { getLoginRouteForRole } from '../utils/access';
import { readStorage, removeStorage, STORAGE_KEYS } from '../utils/storage';

function isAuthenticationRequest(url: string) {
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/login/otp/request') ||
    url.includes('/auth/login/otp/verify')
  );
}

function resolveLoginPathFromStoredUser() {
  try {
    const rawUser = readStorage(STORAGE_KEYS.user);
    const role = rawUser ? JSON.parse(rawUser)?.role : '';
    return getLoginRouteForRole(role);
  } catch {
    return '/operacional/login';
  }
}

function resolveApiBaseUrl() {
  const envApiUrl = ((import.meta as any).env.VITE_API_URL || '').trim();
  if (envApiUrl) return envApiUrl;

  if (typeof window === 'undefined') {
    return 'http://localhost:3001';
  }

  const protocol = window.location.protocol;
  if (protocol === 'capacitor:' || protocol === 'ionic:') {
    // Android emulator host loopback. Em dispositivo físico, definir VITE_API_URL explícita.
    return 'http://10.0.2.2:3001';
  }

  return `${window.location.protocol}//${window.location.hostname}:3001`;
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = readStorage(STORAGE_KEYS.token);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = String(error.config?.url || '');
    if (error.response?.status === 401 && !isAuthenticationRequest(requestUrl)) {
      const loginPath = resolveLoginPathFromStoredUser();
      removeStorage(STORAGE_KEYS.token);
      removeStorage(STORAGE_KEYS.user);
      if (window.location.pathname !== loginPath) {
        window.location.href = loginPath;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
