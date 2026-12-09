import type { Request, Response, NextFunction } from "express";

export function requireEditor(req: Request, res: Response, next: NextFunction) {
  const role = req.user?.role;

  if (role !== "ADMIN" && role !== "EDITOR") {
    return res.status(403).json({
      error: "Accès interdit : droits insuffisants",
    });
  }

  next();
}
