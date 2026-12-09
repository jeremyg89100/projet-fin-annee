import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { PollController } from "./polls.controller.js";

const pollRouter = Router();

// Toutes les routes nécessitent d'être authentifié
pollRouter.use(authMiddleware);

// Consultation (USER, EDITOR, ADMIN)
pollRouter.get("/", PollController.listPolls);
pollRouter.get("/:id", PollController.getPollDetails);

// Soumission / modification de son vote (USER, EDITOR, ADMIN)
pollRouter.post("/:id/vote", PollController.vote);

// Administration uniquement (création, modification du temps restant, clôture)
pollRouter.post("/", requireAdmin, PollController.createPoll);
pollRouter.patch("/:id/duration", requireAdmin, PollController.updateDuration);
pollRouter.patch("/:id/close", requireAdmin, PollController.closePoll);

export default pollRouter;
