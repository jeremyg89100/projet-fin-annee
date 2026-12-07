import { Router } from "express";
import { getToxicityController } from "./toxicity.controller.js";

const toxicityRouter = Router();

toxicityRouter.get("/", getToxicityController);

export default toxicityRouter;
