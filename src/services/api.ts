import axios from 'axios';

function resolveApiBase(raw: string | undefined, appBase: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (/^https?:\/\/[^/\s]+/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const cleanPath = parsed.pathname.replace(/\/+$/, '');
      if (cleanPath.endsWith('/api')) {
        return `${parsed.origin}${cleanPath}`;
      }
      return `${parsed.origin}${cleanPath}/api`;
    } catch {
      return '/api';
    }
  }
  if (trimmed.startsWith('/')) {
    const cleanCustom = trimmed.replace(/\/+$/, '');
    return cleanCustom.endsWith('/api') ? cleanCustom : `${cleanCustom}/api`;
  }
  const cleanAppBase = (appBase ?? '/').trim().replace(/\/+$/, '');
  return cleanAppBase && cleanAppBase !== '/' ? `${cleanAppBase}/api` : '/api';
}

const runtimeHostingerConfig =
  typeof window !== 'undefined'
    ? ((window as unknown as { __JM_HOSTINGER_CONFIG__?: { apiBaseUrl?: string; appBasePath?: string } })
        .__JM_HOSTINGER_CONFIG__ ?? {})
    : {};

const API_BASE = resolveApiBase(
  runtimeHostingerConfig.apiBaseUrl || import.meta.env?.VITE_API_BASE_URL,
  runtimeHostingerConfig.appBasePath || import.meta.env?.BASE_URL
);

const SESSION_TOKEN_KEY = 'jm_session_token';
const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password/status',
  '/auth/forgot-password/request',
  '/auth/forgot-password/reset',
  '/admin/bootstrap-claim',
  '/admin/bootstrap-status',
  '/super-admin/bootstrap-claim',
  '/super-admin/bootstrap-status',
];

function isValidJwtFormat(token: unknown): token is string {
  if (typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return false;
  return trimmed.split('.').length === 3;
}

function readStoredToken(): string | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_TOKEN_KEY);
    return isValidJwtFormat(raw) ? raw.trim() : null;
  } catch {
    return null;
  }
}

let inMemoryJwtToken: string | null = typeof window !== 'undefined' ? readStoredToken() : null;
let unauthorizedHandler: (() => void) | null = null;

export function setInMemoryToken(token: string | null) {
  const valid = isValidJwtFormat(token) ? token.trim() : null;
  inMemoryJwtToken = valid;
  try {
    if (valid) {
      window.sessionStorage.setItem(SESSION_TOKEN_KEY, valid);
    } else {
      window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // ignore storage restrictions
  }
}

export function getInMemoryToken(): string | null {
  if (inMemoryJwtToken && isValidJwtFormat(inMemoryJwtToken)) {
    return inMemoryJwtToken;
  }
  const stored = typeof window !== 'undefined' ? readStoredToken() : null;
  inMemoryJwtToken = stored;
  return stored;
}

export function registerUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const reqUrl = String(config.url ?? '');
  const isCredentialExchange = PUBLIC_AUTH_PATHS.some((p) => reqUrl.includes(p));
  const activeToken = getInMemoryToken();
  if (activeToken && !isCredentialExchange) {
    config.headers.Authorization = `Bearer ${activeToken}`;
  } else if (config.headers && 'Authorization' in config.headers) {
    delete config.headers.Authorization;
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
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const reqUrl = String(error.config?.url ?? '');
      const isCredentialExchange = PUBLIC_AUTH_PATHS.some((p) => reqUrl.includes(p));
      const sentAuthHeader = Boolean(
        error.config?.headers &&
          (error.config.headers.Authorization || (error.config.headers as Record<string, unknown>).authorization)
      );
      if (!isCredentialExchange && sentAuthHeader) {
        setInMemoryToken(null);
        unauthorizedHandler?.();
      }
    }
    return Promise.reject(error);
  }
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
