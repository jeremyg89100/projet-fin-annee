export const DEFAULT_ERROR_MESSAGE = 'Erreur réseau, réessaie plus tard.';

export function getErrorMessage(error: unknown, fallback = DEFAULT_ERROR_MESSAGE): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
