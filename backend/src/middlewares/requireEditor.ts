import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "./auth.middleware.js";

export function requireEditor(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const role = req.user?.role;

  if (role !== "ADMIN" && role !== "EDITOR") {
    return res.status(403).json({
      error: "Accès interdit : droits insuffisants"
    });
  }

  next();
}