const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const ML_BASE = (import.meta.env.VITE_ML_API_BASE_URL || '').replace(/\/$/, '');

export async function apiPost<T>(path: string, body: unknown, useMl = false): Promise<T> {
  const base = useMl ? ML_BASE : API_BASE;
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || data?.detail || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function apiGet<T>(path: string, useMl = false): Promise<T> {
  const base = useMl ? ML_BASE : API_BASE;
  const res = await fetch(`${base}${path}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || data?.detail || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function apiPostForm<T>(path: string, formData: FormData, useMl = true): Promise<T> {
  const base = useMl ? ML_BASE : API_BASE;
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || data?.detail || `Upload failed (${res.status})`);
  }
  return data as T;
}
