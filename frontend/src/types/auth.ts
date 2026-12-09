export type UserRole = "USER" | "EDITOR" | "ADMIN";

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
}

export interface RegisterPayload {
  lastName: string;
  firstName: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  message?: string;
  user?: AuthUser;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface LoginResponse {
  message?: string;
  token?: string;
  requires2FA?: boolean;
  userId?: string;
}

/** Données transmises entre pages via `navigate(..., { state })`. */
export interface PendingAuthState {
  email?: string;
  userId?: string;
  rememberMe?: boolean;
}
