import { z } from "zod";

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

const dateStringSchema = z
  .string()
  .trim()
  .refine(isValidIsoDate, "Date invalide");

export const createEventSchema = z.object({
  date: dateStringSchema,
  type: z.enum(["SUPPLY", "MAINTENANCE", "CURFEW", "OTHER"]),
  title: z
    .string()
    .trim()
    .min(2, "Titre trop court")
    .max(150, "Titre trop long"),
  description: z.string().trim().max(2000).optional(),
});

export const createNoteSchema = z.object({
  date: dateStringSchema,
  shiftPeriod: z.enum(["MORNING", "EVENING"]),
  content: z
    .string()
    .trim()
    .min(1, "Le contenu de la note est obligatoire")
    .max(2000),
});

export const calendarIdParamSchema = z.object({
  id: z.uuid("Identifiant invalide"),
});

export type CalendarCategoryInput = z.infer<typeof createEventSchema>["type"];
export type ShiftPeriodInput = z.infer<typeof createNoteSchema>["shiftPeriod"];
export type CreateCalendarEventInput = z.infer<typeof createEventSchema>;

export interface CreateShiftNoteInput {
  userId: string;
  date: string;
  shiftPeriod: ShiftPeriodInput;
  content: string;
}
