import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../lib/errors.js";
import {
  calendarIdParamSchema,
  createEventSchema,
  createNoteSchema,
  isValidIsoDate,
} from "../schemas/calendar.schema.js";
import {
  createCalendarEvent,
  createShiftNote,
  deleteCalendarEvent,
  deleteShiftNote,
  getCalendarRange,
  getCurrentMonthRange,
  getShiftNotesRange,
} from "./calendar.service.js";

const MAX_RANGE_DAYS = 366;

function parseCalendarRange(req: Request): { start: string; end: string } {
  const defaultRange = getCurrentMonthRange();

  let start = defaultRange.start;
  if (typeof req.query.start === "string" && req.query.start.trim() !== "") {
    start = req.query.start.trim();
  }

  let end = defaultRange.end;
  if (typeof req.query.end === "string" && req.query.end.trim() !== "") {
    end = req.query.end.trim();
  }

  if (!isValidIsoDate(start) || !isValidIsoDate(end)) {
    throw new AppError(
      400,
      "Les paramètres start et end doivent être des dates valides (YYYY-MM-DD).",
      "INVALID_DATE_RANGE",
    );
  }

  if (start > end) {
    throw new AppError(
      400,
      "La date de start doit être <= à la date end.",
      "INVALID_DATE_RANGE",
    );
  }

  const startMs = Date.parse(`${start}T00:00:00.000Z`);
  const endMs = Date.parse(`${end}T00:00:00.000Z`);
  const diffDays = (endMs - startMs) / (1000 * 60 * 60 * 24);
  if (diffDays > MAX_RANGE_DAYS) {
    throw new AppError(
      400,
      `La plage demandée ne peut pas dépasser ${MAX_RANGE_DAYS} jours.`,
      "DATE_RANGE_TOO_LARGE",
    );
  }

  return { start, end };
}

export async function getCalendarController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { start, end } = parseCalendarRange(req);
    const data = await getCalendarRange(start, end);
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getShiftNotesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { start, end } = parseCalendarRange(req);
    const data = await getShiftNotesRange(start, end);
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createCalendarEventController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = createEventSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Données d'événement invalides",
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
  req: Request,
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

export async function deleteCalendarEventController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = calendarIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: "Identifiant d'évènement invalide." });
    }

    await deleteCalendarEvent(parsed.data.id);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

export async function deleteShiftNoteController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = calendarIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      return res.status(400).json({ error: "Identifiant de note invalide." });
    }

    await deleteShiftNote(parsed.data.id);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}
