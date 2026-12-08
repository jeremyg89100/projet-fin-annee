import type { Request, Response } from "express";
import { getToxicityState, setToxicityLevel } from "./toxicity.service.js";

export function getToxicityController(_req: Request, res: Response): void {
  res.status(200).json(getToxicityState());
}

export function triggerRedAlertController(_req: Request, res: Response): void {
  const updatedState = setToxicityLevel(70);
  res.status(200).json(updatedState);
}

export function clearAlertController(_req: Request, res: Response): void {
  const updatedState = setToxicityLevel(25);
  res.status(200).json(updatedState);
}

export function triggerSixSevenController(_req: Request, res: Response): void {
  const updatedState = setToxicityLevel(67);
  res.status(200).json(updatedState);
}
