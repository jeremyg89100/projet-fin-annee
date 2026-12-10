import { clearToken, getToken } from "./tokenStorage";

const rawApiOrigin = (import.meta.env.VITE_API_URL ?? "").trim();

/** Origine du backend en prod (ex: https://steamcityback.onrender.com), vide en dev (proxy Vite). */
export const API_ORIGIN = rawApiOrigin.replace(/\/+$/, "");

/** Préfixe de toutes les routes du backend. */
export const API_BASE_URL = `${API_ORIGIN}/api/v1`;

const REQUEST_TIMEOUT_MS = 10_000;
const UPLOAD_TIMEOUT_MS = 30_000;

/** Erreur renvoyée par l'API. `status` vaut 0 quand le serveur n'a pas répondu. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isApiError(error: unknown, status?: number): error is ApiError {
  return (
    error instanceof ApiError &&
    (status === undefined || error.status === status)
  );
}

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  cache?: RequestCache;
  /** Message affiché pour un code HTTP quand le serveur n'en fournit pas. */
  errorMessages?: Partial<Record<number, string>>;
}

/** Message par défaut selon le code HTTP : les 4xx viennent de la requête, seuls les 5xx viennent du serveur. */
const DEFAULT_ERROR_MESSAGES: Record<number, string> = {
  400: "Les informations envoyées sont invalides.",
  401: "Tu dois être connecté pour faire ça.",
  403: "Tu n'as pas les droits pour faire ça.",
  404: "Cette fonctionnalité n'est pas disponible pour le moment.",
  409: "Cette action est en conflit avec des données existantes.",
  429: "Trop de tentatives. Patiente un peu avant de réessayer.",
};

function defaultErrorMessage(status: number): string {
  if (DEFAULT_ERROR_MESSAGES[status]) return DEFAULT_ERROR_MESSAGES[status];
  if (status >= 500)
    return `Le serveur a rencontré un problème (${status}). Réessaie plus tard.`;
  return `La requête a été refusée (${status}).`;
}

async function readJson(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return null;
  return response.json().catch(() => null);
}

function readServerMessage(data: unknown): string | undefined {
  if (!data || typeof data !== "object") return undefined;
  const { message, error } = data as { message?: unknown; error?: unknown };
  if (typeof message === "string") return message;
  if (typeof error === "string") return error;
  return undefined;
}

/**
 * Point d'entrée unique pour appeler le backend :
 * ajoute le token, sérialise le corps, gère le délai d'attente et transforme les erreurs en `ApiError`.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, cache, errorMessages = {} } = options;
  const isFormData = body instanceof FormData;
  const token = getToken();
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    isFormData ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS,
  );

  let httpResponse: Response;
  try {
    httpResponse = await fetch(`${API_BASE_URL}${path}`, {
      method,
      cache,
      headers: {
        Accept: "application/json",
        // Pour un FormData, le navigateur ajoute lui-même le Content-Type avec le boundary
        ...(body !== undefined &&
          !isFormData && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (networkError) {
    const timedOut =
      networkError instanceof DOMException &&
      networkError.name === "AbortError";
    throw new ApiError(
      timedOut
        ? "Le serveur met trop de temps à répondre. Réessaie dans un instant."
        : "Impossible de joindre le serveur. Réessaie plus tard.",
      0,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (httpResponse.status === 401) {
    clearToken();
  }

  const payload = await readJson(httpResponse);

  if (!httpResponse.ok) {
    throw new ApiError(
      readServerMessage(payload) ??
        errorMessages[httpResponse.status] ??
        defaultErrorMessage(httpResponse.status),
      httpResponse.status,
    );
  }

  return (payload ?? {}) as T;
}
