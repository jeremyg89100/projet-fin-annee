import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import {
  createCalendarEventController,
  createShiftNoteController,
  deleteCalendarEventController,
  deleteShiftNoteController,
  getCalendarController,
  getShiftNotesController,
} from "./calendar.controller.js";

export const calendarRouter = Router();
calendarRouter.get("/", getCalendarController);
calendarRouter.post(
  "/",
  authMiddleware,
  requireAdmin,
  createCalendarEventController,
);
calendarRouter.delete(
  "/:id",
  authMiddleware,
  requireAdmin,
  deleteCalendarEventController,
);

export const notesRouter = Router();
notesRouter.get("/", authMiddleware, requireAdmin, getShiftNotesController);
notesRouter.post("/", authMiddleware, requireAdmin, createShiftNoteController);
notesRouter.delete(
  "/:id",
  authMiddleware,
  requireAdmin,
  deleteShiftNoteController,
);
