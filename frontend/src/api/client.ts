import { clearToken, getToken } from './tokenStorage';

/** Préfixe de toutes les routes du backend (le proxy Vite redirige /api vers le serveur). */
export const API_BASE_URL = '/api/v1';

const REQUEST_TIMEOUT_MS = 10_000;

/** Erreur renvoyée par l'API. `status` vaut 0 quand le serveur n'a pas répondu. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function isApiError(error: unknown, status?: number): error is ApiError {
  return error instanceof ApiError && (status === undefined || error.status === status);
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  /** Message affiché pour un code HTTP quand le serveur n'en fournit pas. */
  errorMessages?: Partial<Record<number, string>>;
}

async function readJson(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return null;
  return response.json().catch(() => null);
}

function readServerMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const { message, error } = data as { message?: unknown; error?: unknown };
  if (typeof message === 'string') return message;
  if (typeof error === 'string') return error;
  return undefined;
}

/**
 * Point d'entrée unique pour appeler le backend :
 * ajoute le token, sérialise le corps, gère le délai d'attente et transforme les erreurs en `ApiError`.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, errorMessages = {} } = options;
  const token = getToken();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'AbortError';
    throw new ApiError(
      timedOut
        ? 'Le serveur met trop de temps à répondre. Réessaie dans un instant.'
        : 'Impossible de joindre le serveur. Réessaie plus tard.',
      0,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const data = await readJson(response);

  if (response.status === 401) clearToken();

  if (!response.ok) {
    throw new ApiError(
      readServerMessage(data) ?? errorMessages[response.status] ?? `Erreur serveur (${response.status}).`,
      response.status,
    );
  }

  return (data ?? {}) as T;
}
