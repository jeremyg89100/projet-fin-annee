import { apiRequest } from "./client";
import type { LogEntry } from "../types/log";
import type { NewPromoCode, PromoCode } from "../types/promoCode";
import type { UserRequest } from "../types/userRequest";

type RawLog = Record<string, unknown>;

const LIST_KEYS = ["logs", "data", "errors", "entries"];
const PROMO_LIST_KEYS = ["promoCodes", "discounts", "data", "items"];

const ADMIN_ERRORS = {
  401: "Ta session a expiré, reconnecte-toi.",
  403: "Accès réservé aux administrateurs.",
};

const firstString = (log: RawLog, keys: string[]): string | null => {
  for (const key of keys) {
    const value = log[key];
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number") return String(value);
  }
  return null;
};

/** Le backend peut renvoyer un tableau, ou un objet qui contient le tableau (`{ logs: [...] }`…). */
function extractList(response: unknown): unknown[] {
  if (Array.isArray(response)) return response;
  if (response && typeof response === "object") {
    const object = response as RawLog;
    const listKey = LIST_KEYS.find((key) => Array.isArray(object[key]));
    if (listKey) return object[listKey] as unknown[];
    return Object.keys(object).length > 0 ? [object] : [];
  }
  if (typeof response === "string" && response.trim()) return [response];
  return [];
}

function extractPromoCodes(response: unknown): PromoCode[] {
  if (Array.isArray(response)) return response as PromoCode[];
  if (response && typeof response === "object") {
    const object = response as Record<string, unknown>;
    const key = PROMO_LIST_KEYS.find((listKey) =>
      Array.isArray(object[listKey]),
    );
    if (key) return object[key] as PromoCode[];
  }
  return [];
}

function toLogEntry(raw: unknown, index: number): LogEntry {
  if (!raw || typeof raw !== "object") {
    return {
      id: String(index),
      date: null,
      level: null,
      message: String(raw),
      method: null,
      url: null,
      status: null,
      raw,
    };
  }

  const log = raw as RawLog;
  const nestedError =
    log.error && typeof log.error === "object" ? (log.error as RawLog) : null;
  const status = Number(log.status ?? log.statusCode ?? nestedError?.status);

  return {
    id: firstString(log, ["id", "_id"]) ?? String(index),
    date: firstString(log, ["timestamp", "date", "time", "createdAt"]),
    level: firstString(log, ["level", "type", "severity"]),
    message:
      firstString(log, ["message", "msg", "error"]) ??
      (nestedError && firstString(nestedError, ["message"])) ??
      "Erreur sans message",
    method: firstString(log, ["method"]),
    url: firstString(log, ["url", "path", "route", "originalUrl"]),
    status: Number.isFinite(status) && status > 0 ? status : null,
    raw,
  };
}

/** Journal d'erreurs du backend, du plus récent au plus ancien quand les dates sont connues. */
export async function getErrorLogs(): Promise<LogEntry[]> {
  const response = await apiRequest<unknown>("/admin/logger-dev", {
    errorMessages: {
      ...ADMIN_ERRORS,
      404: "La route des logs n'existe pas sur ce serveur.",
    },
  });

  const entries = extractList(response).map(toLogEntry);
  const time = (entry: LogEntry) =>
    entry.date ? new Date(entry.date).getTime() || 0 : 0;
  return entries.sort((a, b) => time(b) - time(a));
}

export async function getUserRequests(page = 1): Promise<UserRequest[]> {
  const safePage = Math.max(1, Math.floor(page) || 1);
  return apiRequest<UserRequest[]>(`/user-requests?page=${safePage}`, {
    errorMessages: {
      ...ADMIN_ERRORS,
      404: "La route des demandes utilisateurs n'existe pas encore.",
    },
  });
}

export async function deleteUserRequest(id: string): Promise<void> {
  await apiRequest(`/user-requests/${encodeURIComponent(id)}`, {
    method: "DELETE",
    errorMessages: {
      ...ADMIN_ERRORS,
      404: "Cette demande est introuvable.",
    },
  });
}

export async function getPromoCodes(): Promise<PromoCode[]> {
  const response = await apiRequest<unknown>("/admin/promo-code", {
    errorMessages: {
      ...ADMIN_ERRORS,
      404: "La route des codes promo est introuvable.",
    },
  });
  return extractPromoCodes(response);
}

export async function createPromoCode(promoCode: NewPromoCode): Promise<void> {
  await apiRequest("/admin/promo-code", {
    method: "POST",
    body: promoCode,
    errorMessages: {
      ...ADMIN_ERRORS,
      409: "Ce code promo existe déjà.",
    },
  });
}

export async function deletePromoCode(id: string): Promise<void> {
  await apiRequest(`/admin/promo-code/${encodeURIComponent(id)}`, {
    method: "DELETE",
    errorMessages: {
      ...ADMIN_ERRORS,
      404: "Ce code promo est introuvable.",
    },
  });
}

export async function desactivatePromoCode(id: string): Promise<void> {
  await apiRequest(`/admin/promo-code/${encodeURIComponent(id)}/desactivate`, {
    method: "PATCH",
    errorMessages: {
      ...ADMIN_ERRORS,
      404: "Ce code promo est introuvable.",
    },
  });
}
