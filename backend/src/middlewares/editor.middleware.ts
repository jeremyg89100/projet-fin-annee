import { Request, Response, NextFunction } from "express";

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== "EDITOR") {
    return res.status(403).json({ error: "Accès interdit" });
  }
  next();
}
