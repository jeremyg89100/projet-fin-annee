/**
 * URL de base de l'API.
 * Configurable via VITE_API_URL dans un futur fichier .env côté front.
 * Si non définie, on appelle directement les routes relatives (pratique avec un proxy Vite).
 */
export const API_BASE_URL = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`;