import { Router } from "express";
import {
  clearAlertController,
  getToxicityController,
  triggerRedAlertController,
  triggerSixSevenController,
} from "./toxicity.controller.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const toxicityRouter = Router();

toxicityRouter.get("/", getToxicityController);

toxicityRouter.use(authMiddleware);
toxicityRouter.use(requireAdmin);

toxicityRouter.post("/red-alert", triggerRedAlertController);

toxicityRouter.post("/no-alert", clearAlertController);

toxicityRouter.post("/six-seven", triggerSixSevenController);

export default toxicityRouter;
