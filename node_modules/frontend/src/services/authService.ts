import type {
  LoginFormPayload,
  LoginFormResponse,
  RegisterFormPayload,
  RegisterFormResponse,
} from '../types/auth.types';

/**
 * URL de base de l'API.
 * Configurable via VITE_API_URL dans un futur fichier .env côté front.
 * Si non définie, on appelle directement les routes relatives (pratique avec un proxy Vite).
 */
const API_BASE_URL = import.meta.env.VITE_API_URL ?? '';

interface ApiErrorPayload {
  message?: string;
  error?: string;
}

async function postJson<TResponse, TPayload>(
  endpoint: string,
  payload: TPayload,
  statusMessages: Partial<Record<number, string>>
): Promise<TResponse> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const data: unknown = isJson ? await response.json() : null;

    if (!response.ok) {
      const errorData = (data ?? {}) as ApiErrorPayload;
      const serverMessage = errorData.message ?? errorData.error;

      if (serverMessage) {
        throw new Error(serverMessage);
      }

      const mappedMessage = statusMessages[response.status];
      if (mappedMessage) {
        throw new Error(mappedMessage);
      }

      throw new Error(`Erreur serveur (${response.status}). Réessaie dans un instant.`);
    }

    return (data ?? {}) as TResponse;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('Le serveur met trop de temps à répondre. Réessaie dans un instant.', {
        cause: error,
      });
    }

    if (error instanceof TypeError) {
      throw new Error(
        'Impossible de joindre le serveur de la colonie. Vérifie que le back-end est lancé.',
        { cause: error }
      );
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Une erreur inattendue est survenue lors de la transmission.', {
      cause: error,
    });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Envoie les données du formulaire d'inscription à l'endpoint POST /registerForm.
 */
export async function submitRegisterForm(
  payload: RegisterFormPayload
): Promise<RegisterFormResponse> {
  return postJson<RegisterFormResponse, RegisterFormPayload>('/registerForm', payload, {
    400: 'Les informations saisies sont invalides. Vérifie tes champs.',
    404: "L'endpoint /registerForm est introuvable côté serveur.",
    409: 'Cette adresse email est déjà enregistrée dans le registre de la colonie.',
  });
}

/**
 * Envoie les identifiants de connexion à l'endpoint POST /login.
 */
export async function submitLoginForm(payload: LoginFormPayload): Promise<LoginFormResponse> {
  return postJson<LoginFormResponse, LoginFormPayload>('/login', payload, {
    400: 'Les informations saisies sont invalides. Vérifie tes champs.',
    401: 'Adresse email ou mot de passe incorrect.',
    403: 'Accès refusé. Ton compte est suspendu ou non vérifié.',
    404: "L'endpoint /login est introuvable côté serveur.",
  });
}
