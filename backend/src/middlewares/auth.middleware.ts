import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";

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
  const authHeader = req.headers.authorization;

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

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({ error: "Accès interdit" });
  }
  next();
}

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: {
    error:
      "Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.",
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

export const resendCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  message: {
    error: "Trop de demandes de renvoi de code, veuillez patienter 15 minutes",
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
