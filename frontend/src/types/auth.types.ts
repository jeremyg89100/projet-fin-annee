/**
 * Types alignés sur le modèle Prisma `User` (message.txt)
 * et les maquettes d'authentification "La Colonie".
 */

/** Payload envoyé à l'endpoint POST /registerForm */
export interface RegisterFormPayload {
  /** Correspond à `User.lastName` (VarChar 100) */
  lastName: string;
  /** Correspond à `User.firstName` (VarChar 100) */
  firstName: string;
  /** Correspond à `User.email` (VarChar 320, unique) */
  email: string;
  /** Mot de passe en clair transmis en HTTPS au back pour hashage (`User.passwordHash`) */
  password: string;
}

/** État interne du formulaire d'inscription côté Front */
export interface RegisterFormValues extends RegisterFormPayload {
  confirmPassword: string;
  acceptPolicy: boolean;
}

export interface AuthUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'USER' | 'EDITOR' | 'ADMIN';
  isEmailVerified: boolean;
}

export interface CurrentUserResponse {
  user: AuthUserSummary;
}

export interface RegisterFormResponse {
  message?: string;
  user?: AuthUserSummary;
}

export interface RegisterFormErrors {
  lastName?: string;
  firstName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  acceptPolicy?: string;
  global?: string;
}

/** Payload envoyé à l'endpoint POST /login */
export interface LoginFormPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

/** État interne du formulaire de connexion côté Front */
export type LoginFormValues = LoginFormPayload;

export interface LoginFormResponse {
  message?: string;
  token?: string;
  requires2FA?: boolean;
  userId?: string;
  user?: Omit<AuthUserSummary, 'isEmailVerified'>;
}

export interface LoginFormErrors {
  email?: string;
  password?: string;
  global?: string;
}
