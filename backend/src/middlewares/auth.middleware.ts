import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { isUserRevoked } from "../security/blacklist.service.js";

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    role: string;
  };
}

export async function authMiddleware(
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
    const secret = env.JWT_SECRET;

    const decoded = jwt.verify(token, secret) as {
      userId: string;
      role: string;
    };

    const isRevoked = await isUserRevoked(decoded.userId);

    if (isRevoked) {
      return res.status(401).json({
        error: "Compte suspendu ou session révoquée",
        code: "USER_REVOKED",
      });
    }

    req.user = { userId: decoded.userId, role: decoded.role };

    return next();
  } catch {
    return res.status(401).json({ error: "Jeton invalide ou expiré" });
  }
}
