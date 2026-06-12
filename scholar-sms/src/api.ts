const TOKEN_KEY = 'scholar_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(t: string | null) {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function api(path: string, options: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export const http = {
  get: (p: string) => api(p),
  post: (p: string, body?: any) => api(p, { method: 'POST', body: JSON.stringify(body || {}) }),
  put: (p: string, body?: any) => api(p, { method: 'PUT', body: JSON.stringify(body || {}) }),
  del: (p: string) => api(p, { method: 'DELETE' }),
};
