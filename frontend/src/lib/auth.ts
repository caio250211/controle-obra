const KEY = "obra_token";

export function getTokenSalvo(): string | null {
  return localStorage.getItem(KEY);
}

export function salvarToken(token: string) {
  localStorage.setItem(KEY, token);
}

export function limparToken() {
  localStorage.removeItem(KEY);
}
