import { apiRequest } from './client';
import type { PublicLog } from '../types/publicLog';

interface PublicLogsResponse {
  logs: PublicLog[];
}

/** Logs publics , du plus récent au plus ancien (route GET /log-public). */
export async function getPublicLogs(): Promise<PublicLog[]> {
  const response = await apiRequest<PublicLogsResponse | PublicLog[]>('/log-public', {
    errorMessages: { 404: 'Le journal de SteamCity est indisponible pour le moment.' },
  });
  const logs = Array.isArray(response) ? response : response.logs;
  return Array.isArray(logs) ? logs.filter((log) => log && typeof log.message === 'string') : [];
}
