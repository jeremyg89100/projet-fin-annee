
import type {
  LoginFormPayload,
  LoginFormResponse,
  RegisterFormPayload,
  RegisterFormResponse,
} from '../types/auth.types';

import { API_BASE_URL } from './apiConfig';
import { authHeaders } from './session';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface ApiErrorPayload {
  message?: string;
  error?: string;
}

type HttpMethod = 'GET' | 'POST';

async function authRequest<TResponse = unknown>(
  endpoint: string,
  method: HttpMethod,
  payload?: unknown,
  statusMessages: Partial<Record<number, string>> = {}
): Promise<TResponse> {
  const controller = new AbortController();

  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, 10000);

  try {
    const response = await fetch(`${API_BASE_URL}/auth${endpoint}`, {
      method,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...authHeaders(),
        ...(payload !== undefined && {
          'Content-Type': 'application/json',
        }),
      },
      ...(payload !== undefined && {
        body: JSON.stringify(payload),
      }),
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') ?? '';

    const data: unknown = contentType.includes('application/json')
      ? await response.json()
      : null;

    if (!response.ok) {
      const errorData = (data ?? {}) as ApiErrorPayload;

      throw new ApiError(
        errorData.message ??
          errorData.error ??
          statusMessages[response.status] ??
          `Erreur serveur (${response.status}).`,
        response.status
      );
    }

    return (data ?? {}) as TResponse;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(
        'Le serveur met trop de temps à répondre. Réessaie dans un instant.',
        { cause: error }
      );
    }

    if (error instanceof TypeError) {
      throw new Error(
        'Impossible de joindre le serveur. Vérifie que le back-end est lancé.',
        { cause: error }
      );
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Une erreur inattendue est survenue.', {
      cause: error,
    });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

// INSCRIPTION
export function submitRegisterForm(
  payload: RegisterFormPayload
): Promise<RegisterFormResponse> {
  return authRequest('/register', 'POST', payload, {
    400: 'Les informations saisies sont invalides.',
    409: 'Cette adresse email est déjà utilisée.',
  });
}

// CONNEXION
export function submitLoginForm(
  payload: LoginFormPayload
): Promise<LoginFormResponse> {
  return authRequest('/login', 'POST', payload, {
    400: 'Les informations saisies sont invalides.',
    401: 'Adresse email ou mot de passe incorrect.',
    403: 'Accès refusé ou compte non vérifié.',
  });
}

// VÉRIFICATION DE L'ÉTAT DE LA 2FA
export function verify2FA(
  params?: Record<string, string>
): Promise<unknown> {
  const query = params
    ? `?${new URLSearchParams(params).toString()}`
    : '';

  return authRequest(`/verify-2fa${query}`, 'GET');
}

// VÉRIFICATION DU CODE 2FA
export function verify2FACode(payload: {
  userId: string;
  code: string;
}): Promise<{ token?: string; userId?: string }> {
  return authRequest('/verify-2fa-code', 'POST', payload, {
    400: 'Code à 6 chiffres requis.',
    500: 'Code incorrect ou expiré.',
  });
}

// RENVOI DU CODE 2FA
export function resend2FA(payload: { userId: string }): Promise<unknown> {
  return authRequest('/resend-2fa-code', 'POST', payload);
}

// RENVOI DU LIEN DE VÉRIFICATION DU MAIL
export function resendVerificationLink(payload: {
  userId: string;
}): Promise<unknown> {
  return authRequest('/resend-2fa', 'POST', payload);
}

export function resendVerificationEmail(
  payload: { email: string }
): Promise<unknown> {
  return authRequest('/resend-verification-email', 'POST', payload);
}

// MOT DE PASSE OUBLIÉ
export function forgotPassword(payload: unknown): Promise<unknown> {
  return authRequest('/forgot-password', 'POST', payload);
}

// RÉINITIALISATION DU MOT DE PASSE
export function resetPassword(payload: unknown): Promise<unknown> {
  return authRequest('/reset-password', 'POST', payload);
}

// UTILISATEUR CONNECTÉ
export function getCurrentUser<TResponse = unknown>(): Promise<TResponse> {
  return authRequest<TResponse>('/me', 'GET');
}

// DÉCONNEXION
export function logout(): Promise<unknown> {
  return authRequest('/logout', 'POST');
}
