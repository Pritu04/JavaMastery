import axios from 'axios';

function resolveApiBase(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (/^https?:\/\/[^/\s]+/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return `${parsed.origin}${parsed.pathname.replace(/\/$/, '')}/api`;
    } catch {
      return '/api';
    }
  }
  return '/api';
}

const API_BASE = resolveApiBase(import.meta.env.VITE_API_BASE_URL);

let inMemoryJwtToken: string | null = null;

export function setInMemoryToken(token: string | null) {
  inMemoryJwtToken = token;
}

export function getInMemoryToken(): string | null {
  return inMemoryJwtToken;
}

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryJwtToken) {
    config.headers.Authorization = `Bearer ${inMemoryJwtToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const contentType = String(response.headers?.['content-type'] ?? '').toLowerCase();
    if (
      contentType.includes('text/html') ||
      (typeof response.data === 'string' && response.data.trimStart().startsWith('<'))
    ) {
      return Promise.reject(new Error('API server is still warming up. Please retry in a moment.'));
    }
    return response;
  },
  (error) => Promise.reject(error)
);

export function ensureArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (Array.isArray(obj.content)) return obj.content as T[];
    if (Array.isArray(obj.items)) return obj.items as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

export function extractApiError(err: unknown, fallback = 'Request failed'): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.error || err.response?.data?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (err.response?.status === 404) {
      return 'Requested resource or quiz room was not found (404).';
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
