import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { isTokenRevoked } from "../security/blacklist.service.js";

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Jeton d'accès manquant" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as {
      userId: string;
      role: string;
      iat?: number;
    };

    const revoked = await isTokenRevoked(decoded.userId, token, decoded.iat);

    if (revoked) {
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

// On met en place un middleware pour récupérer le rôle ou laisser passer la personne en anonyme si pas co
export async function optionalAuthMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as {
      userId: string;
      role: string;
      iat?: number;
    };

    const revoked = await isTokenRevoked(decoded.userId, token, decoded.iat);
    if (!revoked) {
      req.user = { userId: decoded.userId, role: decoded.role };
    }
  } catch {}

  return next();
}
