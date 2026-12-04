import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";
import {
  createCalendarEvent,
  createShiftNote,
  getCalendarRange,
  getCurrentMonthRange,
  isValidIsoDate,
  type CalendarCategoryInput,
  type ShiftPeriodInput,
} from "./calendar.service.js";
import { EventEmitterAsyncResource } from "node:events";
import { CalendarCategory, ShiftPeriod } from "../generated/prisma/enums.js";

const dateStringSchema = z
  .string()
  .trim()
  .refine(isValidIsoDate, "Date invalide");

const createEventSchema = z.object({
  date: dateStringSchema,
  type: z.enum(["SUPPLY", "MAINTENANCE", "CURFEW", "OTHER"]),
  title: z
    .string()
    .trim()
    .min(2, "Titre trop court")
    .max(150, "Titre trop long"),
  description: z.string().trim().max(2000).optional(),
});

const createNoteSchema = z.object({
  date: dateStringSchema,
  shiftPeriod: z.enum(["MORNING", "EVENING"]),
  content: z
    .string()
    .trim()
    .min(1, "Le contenu de la note est obligatoire")
    .max(2000),
});

export async function getCalendarController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const defaultRange = getCurrentMonthRange();
    const start =
      typeof req.query.start === "string" && req.query.start.trim() !== ""
        ? req.query.start.trim()
        : defaultRange.start;
    const end =
      typeof req.query.end === "string" && req.query.end.trim() !== ""
        ? req.query.end.trim()
        : defaultRange.end;

    if (!isValidIsoDate(start) || !isValidIsoDate(end)) {
      return res.status(400).json({
        error:
          "Les paramètres start et end doivent être des dates valides (YYYY-MM-DD).",
      });
    }
    if (start > end) {
      return res.status(400).json({
        error: "La date de start doit être <= à la date end.",
      });
    }

    const data = await getCalendarRange(start, end);
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createCalendarEventController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = createEventSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Donnée d'événement invalides",
        details: z.treeifyError(parsed.error),
      });
    }

    const event = await createCalendarEvent(parsed.data);
    return res.status(201).json({ event });
  } catch (error) {
    return next(error);
  }
}

export async function createShiftNoteController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentification requise." });
    }

    const parsed = createNoteSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Données de note invalides",
        details: z.treeifyError(parsed.error),
      });
    }
    const note = await createShiftNote({
      userId: req.user.userId,
      ...parsed.data,
    });
    return res.status(201).json({ note });
  } catch (error) {
    return next(error);
  }
}
