import axios, { AxiosRequestConfig } from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// In-flight request deduplication — prevents duplicate simultaneous GET calls
const inFlight = new Map<string, Promise<unknown>>();

export const dedupedGet = <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
  const key = url + JSON.stringify(config?.params || {});
  if (inFlight.has(key)) return inFlight.get(key) as Promise<T>;
  const req = api.get<T>(url, config).then((r) => r.data).finally(() => inFlight.delete(key));
  inFlight.set(key, req);
  return req as Promise<T>;
};

// Client-side cache with TTL
const clientCache = new Map<string, { data: unknown; expires: number }>();

export const cachedGet = async <T>(url: string, ttlMs = 60000, config?: AxiosRequestConfig): Promise<T> => {
  const key = url + JSON.stringify(config?.params || {});
  const cached = clientCache.get(key);
  if (cached && Date.now() < cached.expires) return cached.data as T;
  const data = await dedupedGet<T>(url, config);
  clientCache.set(key, { data, expires: Date.now() + ttlMs });
  return data;
};

export const bustClientCache = (prefix: string) => {
  const toDelete: string[] = [];
  clientCache.forEach((_, key) => { if (key.startsWith(prefix)) toDelete.push(key); });
  toDelete.forEach((k) => clientCache.delete(k));
};

export default api;
