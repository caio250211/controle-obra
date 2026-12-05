// Conexão com o servidor do Controle de Obra no Render
const BASE = "https://controle-obra-d75m.onrender.com/api";

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(`request failed with ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

type JsonBody = unknown;

type TokenGetter = () => Promise<string | null>;
let tokenGetter: TokenGetter | null = null;

export function setTokenGetter(getter: TokenGetter | null) {
  tokenGetter = getter;
}

async function request<T>(
  method: string,
  path: string,
  body?: JsonBody
): Promise<T> {
  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (tokenGetter) {
    const token = await tokenGetter();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new ApiError(res.status, errBody);
  }

  if (res.status === 204) return undefined as T;

  return (await res.json()) as T;
}

export const apiGet = <T>(path: string) =>
  request<T>("GET", path);

export const apiPost = <T>(path: string, body?: JsonBody) =>
  request<T>("POST", path, body ?? null);

export const apiPut = <T>(path: string, body?: JsonBody) =>
  request<T>("PUT", path, body ?? null);

export const apiPatch = <T>(path: string, body?: JsonBody) =>
  request<T>("PATCH", path, body ?? null);

export const apiDelete = <T>(path: string) =>
  request<T>("DELETE", path);

export async function apiUpload<T>(
  path: string,
  file: File
): Promise<T> {
  const headers: Record<string, string> = {};

  if (tokenGetter) {
    const token = await tokenGetter();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const form = new FormData();
  form.append("foto", file);

  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers,
    body: form,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new ApiError(res.status, errBody);
  }

  return (await res.json()) as T;
}
