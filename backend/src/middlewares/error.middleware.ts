import type { Request, Response, NextFunction } from "express";
import { Prisma } from "../generated/prisma/client.js";
import z, { ZodError } from "zod";

export function errorMiddleware(
  error: any,
  request: Request,
  response: Response,
  next: NextFunction,
) {
  if (error instanceof ZodError) {
    return response.status(400).json({
      error: "Données d'entrée invalides",
      details: z.treeifyError(error),
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return response.status(409).json({
        error: "Cette ressource ou cet identifiant existe déjà ",
      });
    }

    if (error.code === "P2025") {
      return response.status(404).json({
        error: "Ressource introuvable ",
      });
    }
  }

  if (typeof error === "object" && error !== null && "status" in error) {
    return response.status(error.status).json({
      message: error.message,
    });
  }

  console.error("Uncaught error:", error);

  return response.status(500).json({
    message: "Une erreur interne est survenue.",
    ...(process.env.NODE_ENV !== "production" && { stack: error.stack }),
  });
}
