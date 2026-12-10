import { apiRequest } from "./client";
import type { ContactMessage } from "../types/contact";
import type { UserRequest } from "../types/userRequest";

type RawUserRequest = Record<string, unknown>;

const ADMIN_ERRORS = {
  401: "Ta session a expiré, reconnecte-toi.",
  403: "Accès réservé aux administrateurs.",
};

const text = (raw: RawUserRequest, keys: string[]): string => {
  for (const key of keys) {
    const value = raw[key];
    if (typeof value === "string" || typeof value === "number")
      return String(value);
  }
  return "";
};

function toUserRequest(raw: RawUserRequest): UserRequest {
  return {
    id: text(raw, ["id", "_id", "requestId", "userRequestId"]),
    name: text(raw, ["nom", "name"]),
    email: text(raw, ["email", "mail"]),
    subject: text(raw, ["sujet", "subject"]),
    message: text(raw, ["message", "content"]),
    createdAt: text(raw, ["createdAt", "date"]) || null,
  };
}

/** Le backend peut renvoyer un tableau ou un objet qui le contient (`{ data: [...] }`…). */
function extractList(response: unknown): RawUserRequest[] {
  if (Array.isArray(response)) return response;
  if (response && typeof response === "object") {
    const object = response as Record<string, unknown>;
    const list = [object.data, object.userRequests, object.requests].find(
      Array.isArray,
    );
    if (list) return list as RawUserRequest[];
  }
  return [];
}

/** Envoie le formulaire de contact. */
export async function createUserRequest(
  message: ContactMessage,
): Promise<void> {
  await apiRequest("/user-requests", {
    method: "POST",
    body: {
      name: message.name,
      email: message.email,
      subject: message.subject,
      message: message.message,
    },
  });
}

/** Toutes les demandes, de la plus récente à la plus ancienne quand la date est connue. */
export async function getUserRequests(): Promise<UserRequest[]> {
  const response = await apiRequest<unknown>("/user-requests", {
    errorMessages: ADMIN_ERRORS,
  });
  const time = (request: UserRequest) =>
    request.createdAt ? new Date(request.createdAt).getTime() || 0 : 0;
  return extractList(response)
    .map(toUserRequest)
    .sort((a, b) => time(b) - time(a));
}

export async function deleteUserRequest(id: string): Promise<void> {
  await apiRequest(`/user-requests/${encodeURIComponent(id)}`, {
    method: "DELETE",
    errorMessages: {
      ...ADMIN_ERRORS,
      404: "Cette demande a déjà été supprimée.",
    },
  });
}
