import type { Request, Response } from "express";
import { getToxicityState } from "./toxicity.service.js";

export function getToxicityController(_req: Request, res: Response): void {
  res.status(200).json(getToxicityState());
}
