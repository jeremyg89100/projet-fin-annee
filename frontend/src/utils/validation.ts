const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Longueur minimale imposée par le backend pour tout nouveau mot de passe. */
export const PASSWORD_MIN_LENGTH = 8;

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function isBlank(value: string): boolean {
  return value.trim() === '';
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}

/** Message d'erreur pour un champ email, ou `undefined` s'il est valide. */
export function validateEmail(value: string): string | undefined {
  if (isBlank(value)) return "L'adresse email est obligatoire.";
  if (!isValidEmail(value)) return "Le format de l'adresse email n'est pas valide.";
  return undefined;
}

/** Message d'erreur pour un nouveau mot de passe, ou `undefined` s'il est valide. */
export function validateNewPassword(value: string): string | undefined {
  if (!value) return 'Le mot de passe est obligatoire.';
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`;
  }
  return undefined;
}

export function validatePasswordConfirmation(password: string, confirmation: string): string | undefined {
  if (!confirmation) return 'Confirme le mot de passe.';
  if (confirmation !== password) return 'Les deux mots de passe ne correspondent pas.';
  return undefined;
}
