const TOKEN_KEY = 'colonie.token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Stockage indisponible (navigation privée stricte) : la session ne sera pas conservée.
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Rien à effacer si le stockage est indisponible.
  }
}
