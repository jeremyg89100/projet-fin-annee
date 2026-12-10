import { apiRequest } from "./client";
import type {
  AuthUser,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  RegisterResponse,
} from "../types/auth";

const INVALID_DATA = "Les informations saisies sont invalides.";

export function register(payload: RegisterPayload): Promise<RegisterResponse> {
  return apiRequest("/auth/register", {
    method: "POST",
    body: payload,
    errorMessages: {
      400: INVALID_DATA,
      409: "Cette adresse email est déjà utilisée.",
    },
  });
}

export function login(payload: LoginPayload): Promise<LoginResponse> {
  return apiRequest("/auth/login", {
    method: "POST",
    body: payload,
    errorMessages: {
      400: INVALID_DATA,
      401: "Adresse email ou mot de passe incorrect.",
      403: "Accès refusé ou compte non vérifié.",
    },
  });
}

/** Valide le lien de confirmation reçu par mail après l'inscription. */
export function verifyEmailToken(token: string): Promise<unknown> {
  return apiRequest(`/auth/verify-2fa?${new URLSearchParams({ token })}`, {
    errorMessages: { 400: "Ce lien de confirmation est invalide ou a expiré." },
  });
}

/** Renvoie le lien de confirmation (juste après l'inscription, quand on connaît l'id). */
export function resendVerificationLink(userId: string): Promise<unknown> {
  return apiRequest("/auth/resend-2fa", { method: "POST", body: { userId } });
}

/** Renvoie le lien de confirmation à partir de l'email (ex. connexion refusée). */
export function resendVerificationEmail(email: string): Promise<unknown> {
  return apiRequest("/auth/resend-verification-email", {
    method: "POST",
    body: { email },
  });
}

/** Vérifie le code à 6 chiffres de l'A2F et renvoie le token de session. */
export function verifyTwoFactorCode(
  userId: string,
  code: string,
): Promise<{ token?: string }> {
  return apiRequest("/auth/verify-2fa-code", {
    method: "POST",
    body: { userId, code },
    errorMessages: { 400: "Code à 6 chiffres requis." },
  });
}

export function resendTwoFactorCode(userId: string): Promise<unknown> {
  return apiRequest("/auth/resend-2fa-code", {
    method: "POST",
    body: { userId },
  });
}

export function requestPasswordReset(email: string): Promise<unknown> {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export function resetPassword(
  token: string,
  newPassword: string,
): Promise<unknown> {
  return apiRequest("/auth/reset-password", {
    method: "POST",
    body: { token, newPassword },
  });
}

export async function getCurrentUser(): Promise<AuthUser> {
  const { user } = await apiRequest<{ user: AuthUser }>("/auth/me");
  return user;
}

export function logout(): Promise<unknown> {
  return apiRequest("/auth/logout", { method: "POST" });
}
