import { apiRequest } from './client';

/** Au-delà de ce taux, le backend déclenche une alerte dans les logs publics. */
export const TOXICITY_ALERT_THRESHOLD = 70;

const VALUE_KEYS = ['toxicity', 'toxicite', 'level', 'value', 'rate', 'taux', 'percentage'];

/** Cherche la valeur de la mesure, que le backend renvoie un nombre ou un objet (`{ toxicity: 62 }`, `{ data: {...} }`…). */
function readToxicity(response: unknown): number | null {
  if (typeof response === 'number' || typeof response === 'string') {
    const value = Number(response);
    return Number.isFinite(value) ? value : null;
  }
  if (!response || typeof response !== 'object') return null;

  const object = response as Record<string, unknown>;
  for (const key of VALUE_KEYS) {
    const value = readToxicity(object[key]);
    if (value !== null) return value;
  }
  return 'data' in object ? readToxicity(object.data) : null;
}

/** Dernière mesure de toxicité connue, en pourcentage (0 à 100). */
export async function getLatestToxicity(): Promise<number> {
  const response = await apiRequest<unknown>('/toxicity');
  const value = readToxicity(response);
  if (value === null) throw new Error('Mesure de toxicité illisible.');
  return Math.min(100, Math.max(0, value));
}
