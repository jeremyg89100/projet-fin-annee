import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    role: string;
  };
}

export function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  let authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Jeton d'accès manquant" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const secret = process.env.JWT_SECRET ?? "super-secret-key-dev";

    const decoded = jwt.verify(token, secret) as {
      userId: string;
      role: string;
    };

    req.user = { userId: decoded.userId, role: decoded.role };

    next();
  } catch {
    return res.status(401).json({ error: "Jeton invalide ou expiré" });
  }
}
