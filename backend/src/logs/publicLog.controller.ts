import type { NextFunction, Request, Response } from "express";
import { getPublicLogs } from "./publicLog.service.js";

export async function getPublicLogsController(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const logs = await getPublicLogs();
    return res.status(200).json({ logs });
  } catch (error) {
    return next(error);
  }
}
