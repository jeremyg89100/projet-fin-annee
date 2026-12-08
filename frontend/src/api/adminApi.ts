import { apiRequest } from './client';
import type { LogEntry } from '../types/log';
<<<<<<< HEAD
import type { NewPromoCode } from '../types/promoCode';
=======
import type { UserRequest } from '../types/userRequest';
>>>>>>> dbc40ebd49063c9a528f6258a56e84ec6ad38477

type RawLog = Record<string, unknown>;

const LIST_KEYS = ['logs', 'data', 'errors', 'entries'];

const firstString = (log: RawLog, keys: string[]): string | null => {
  for (const key of keys) {
    const value = log[key];
    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'number') return String(value);
  }
  return null;
};

/** Le backend peut renvoyer un tableau, ou un objet qui contient le tableau (`{ logs: [...] }`…). */
function extractList(response: unknown): unknown[] {
  if (Array.isArray(response)) return response;
  if (response && typeof response === 'object') {
    const object = response as RawLog;
    const listKey = LIST_KEYS.find((key) => Array.isArray(object[key]));
    if (listKey) return object[listKey] as unknown[];
    return Object.keys(object).length > 0 ? [object] : [];
  }
  if (typeof response === 'string' && response.trim()) return [response];
  return [];
}

function toLogEntry(raw: unknown, index: number): LogEntry {
  if (!raw || typeof raw !== 'object') {
    return { id: String(index), date: null, level: null, message: String(raw), method: null, url: null, status: null, raw };
  }

  const log = raw as RawLog;
  const nestedError = log.error && typeof log.error === 'object' ? (log.error as RawLog) : null;
  const status = Number(log.status ?? log.statusCode ?? nestedError?.status);

  return {
    id: firstString(log, ['id', '_id']) ?? String(index),
    date: firstString(log, ['timestamp', 'date', 'time', 'createdAt']),
    level: firstString(log, ['level', 'type', 'severity']),
    message:
      firstString(log, ['message', 'msg', 'error']) ??
      (nestedError && firstString(nestedError, ['message'])) ??
      'Erreur sans message',
    method: firstString(log, ['method']),
    url: firstString(log, ['url', 'path', 'route', 'originalUrl']),
    status: Number.isFinite(status) && status > 0 ? status : null,
    raw,
  };
}

/** Journal d'erreurs du backend, du plus récent au plus ancien quand les dates sont connues. */
export async function getErrorLogs(): Promise<LogEntry[]> {
  const response = await apiRequest<unknown>('/admin/logger-dev', {
    errorMessages: {
      401: 'Ta session a expiré, reconnecte-toi.',
      403: 'Accès réservé aux administrateurs.',
      404: "La route des logs n'existe pas sur ce serveur.",
    },
  });

  const entries = extractList(response).map(toLogEntry);
  const time = (entry: LogEntry) => (entry.date ? new Date(entry.date).getTime() || 0 : 0);
  return entries.sort((a, b) => time(b) - time(a));
}
<<<<<<< HEAD

export async function createPromoCode(promoCode: NewPromoCode): Promise<void> {
  await apiRequest('/admin/promo-code', {
    method: 'POST',
    body: promoCode,
    errorMessages: {
      401: 'Ta session a expiré, reconnecte-toi.',
      403: 'Accès réservé aux administrateurs.',
      409: 'Ce code promo existe déjà.',
=======
export async function getUserRequests(): Promise<UserRequest[]> {
  return apiRequest<UserRequest[]>('/user-requests', {
    errorMessages: {
      401: 'Ta session a expiré, reconnecte-toi.',
      403: 'Accès réservé aux administrateurs.',
      404: "La route des demandes utilisateurs n'existe pas encore.",
    },
  });
}

export async function deleteUserRequest(id: number): Promise<void> {
  await apiRequest(`/user-requests/${id}`, {
    method: 'DELETE',
    errorMessages: {
      401: 'Ta session a expiré, reconnecte-toi.',
      403: 'Accès réservé aux administrateurs.',
      404: 'Cette demande est introuvable.',
>>>>>>> dbc40ebd49063c9a528f6258a56e84ec6ad38477
    },
  });
}
