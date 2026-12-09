import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { Prisma } from "../generated/prisma/client.js";
import z, { ZodError } from "zod";
import { AppError } from "../lib/errors.js";

export function errorMiddleware(
  error: unknown,
  _request: Request,
  response: Response,
  _next: NextFunction,
) {
  // on vérifie les erreurs classique de métier celles qu'on reçoit par le code
  if (error instanceof AppError) {
    return response.status(error.statusCode).json({
      error: error.message,
      ...(error.code && { code: error.code }),
    });
  }

  // erreurs d'upload (taille, champ inattendu, etc.)
  if (error instanceof multer.MulterError) {
    const isTooLarge = error.code === "LIMIT_FILE_SIZE";
    return response.status(isTooLarge ? 413 : 400).json({
      error: isTooLarge
        ? "L'image est trop volumineuse (5 Mo max)."
        : "Fichier invalide.",
      code: error.code,
    });
  }

  // on vérifie les erreurs zod
  if (error instanceof ZodError) {
    return response.status(400).json({
      error: "Données d'entrée invalides",
      details: z.treeifyError(error),
    });
  }

  // on vérifie les erreurs relevé a cause du payload recu donc erreur relever par le server
  if (
    error instanceof SyntaxError &&
    "status" in error &&
    (error as { status?: number }).status === 400
  ) {
    return response.status(400).json({
      error: "Corps JSON invalide.",
    });
  }

  // on vérifie les erreurs prisma de base
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return response.status(409).json({
        error: "Cette ressource ou cet identifiant existe déjà.",
      });
    }

    if (error.code === "P2025") {
      return response.status(404).json({
        error: "Ressource introuvable.",
      });
    }

    if (error.code === "P2023") {
      return response.status(400).json({
        error: "Identifiant invalide.",
      });
    }
  }

  // temporaire pour garder le pont entre toutes nos manière de faire le temps d'unifier
  if (typeof error === "object" && error !== null) {
    const legacy = error as {
      status?: unknown;
      statusCode?: unknown;
      message?: unknown;
    };
    const status =
      typeof legacy.statusCode === "number"
        ? legacy.statusCode
        : typeof legacy.status === "number"
          ? legacy.status
          : null;

    if (status !== null && status >= 400 && status < 600) {
      return response.status(status).json({
        error:
          typeof legacy.message === "string"
            ? legacy.message
            : "Erreur de requête.",
      });
    }
  }

  console.error("Uncaught error:", error);

  return response.status(500).json({
    error: "Une erreur interne est survenue.",
    ...(process.env.NODE_ENV !== "production" &&
      error instanceof Error && { stack: error.stack }),
  });
}
