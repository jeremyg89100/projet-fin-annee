import { apiRequest } from './client';
import type { PublicLog } from '../types/publicLog';

interface PublicLogsResponse {
  logs: PublicLog[];
}

/** Logs publics de la colonie, du plus récent au plus ancien (route GET /log-public). */
export async function getPublicLogs(): Promise<PublicLog[]> {
  const response = await apiRequest<PublicLogsResponse | PublicLog[]>('/log-public', {
    errorMessages: { 404: 'Le journal de la colonie est indisponible pour le moment.' },
  });
  const logs = Array.isArray(response) ? response : response.logs;
  return Array.isArray(logs) ? logs.filter((log) => log && typeof log.message === 'string') : [];
}
