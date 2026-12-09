import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import {
  createCalendarEventController,
  createShiftNoteController,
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

export const notesRouter = Router();
notesRouter.get("/", authMiddleware, requireAdmin, getShiftNotesController);
notesRouter.post("/", authMiddleware, requireAdmin, createShiftNoteController);
