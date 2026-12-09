import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import {
  closePollController,
  createPollController,
  getPollDetailsController,
  listPollsController,
  updatePollDurationController,
  votePollController,
} from "./polls.controller.js";

const pollRouter = Router();

// Toutes les routes nécessitent d'être authentifié
pollRouter.use(authMiddleware);

// Consultation (USER, EDITOR, ADMIN)
pollRouter.get("/", listPollsController);
pollRouter.get("/:id", getPollDetailsController);

// Soumission / modification de son vote (USER, EDITOR, ADMIN)
pollRouter.post("/:id/vote", votePollController);

// Administration uniquement (création, modification du temps restant, clôture)
pollRouter.post("/", requireAdmin, createPollController);
pollRouter.patch("/:id/duration", requireAdmin, updatePollDurationController);
pollRouter.patch("/:id/close", requireAdmin, closePollController);

export default pollRouter;
