import { apiRequest } from "./client";

export type CalendarCategory = "SUPPLY" | "MAINTENANCE" | "CURFEW" | "OTHER";
export type ShiftPeriod = "MORNING" | "EVENING";

export interface CalendarEventItem {
  id: string;
  date: string;
  title: string;
  type: CalendarCategory;
  description: string | null;
  pressureLevel: "CALM" | "BUSY" | "HIGH";
}

export interface ShiftNoteItem {
  id: string;
  userId: string;
  date: string;
  shiftPeriod: ShiftPeriod;
  content: string;
  createdAt: string;
}

export interface CalendarRangeResponse {
  start: string;
  end: string;
  calendarEvents: CalendarEventItem[];
  shiftNotes?: ShiftNoteItem[];
}

export function getCalendarRange(
  start: string,
  end: string,
): Promise<CalendarRangeResponse> {
  const params = new URLSearchParams({ start, end });
  return apiRequest<CalendarRangeResponse>(`/calendar?${params.toString()}`, {
    errorMessages: {
      400: "Plage de dates invalide pour le calendrier.",
    },
  });
}

export function createCalendarEvent(input: {
  date: string;
  type: CalendarCategory;
  title: string;
  description?: string;
}): Promise<{ event: CalendarEventItem }> {
  return apiRequest<{ event: CalendarEventItem }>("/calendar", {
    method: "POST",
    body: input,
    errorMessages: {
      401: "Tu dois être connecté pour ajouter un évènement.",
      400: "Les informations de l'évènement sont invalides.",
    },
  });
}

export function createShiftNote(input: {
  date: string;
  shiftPeriod: ShiftPeriod;
  content: string;
}): Promise<{ note: ShiftNoteItem }> {
  return apiRequest<{ note: ShiftNoteItem }>("/notes", {
    method: "POST",
    body: input,
    errorMessages: {
      401: "Tu dois être connecté pour ajouter une note.",
      400: "Le contenu de la note est invalide.",
    },
  });
}

export function getShiftNotes(
  start: string,
  end: string,
): Promise<{ start: string; end: string; shiftNotes: ShiftNoteItem[] }> {
  const params = new URLSearchParams({ start, end });
  return apiRequest(`/notes?${params.toString()}`, {
    errorMessages: {
      401: "Tu dois être connecté pour voir les notes.",
      403: "Accès réservé aux administrateurs.",
    },
  });
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  await apiRequest(`/calendar/${encodeURIComponent(eventId)}`, {
    method: "DELETE",
    errorMessages: {
      401: "Tu dois être connecté pour supprimer un évènement.",
      403: "Accès réservé aux administrateurs.",
      404: "Cet évènement a déjà été supprimé.",
    },
  });
}

export async function deleteShiftNote(noteId: string): Promise<void> {
  await apiRequest(`/notes/${encodeURIComponent(noteId)}`, {
    method: "DELETE",
    errorMessages: {
      401: "Tu dois être connecté pour supprimer une note.",
      403: "Accès réservé aux administrateurs.",
      404: "Cette note a déjà été supprimée.",
    },
  });
}
