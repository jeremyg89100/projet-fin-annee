import { z } from "zod";
import { Router, Request, Response, NextFunction } from "express";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { registerSchema } from "../../schemas/auth.schema.js";
import argon2 from "argon2";

const router = Router();

router.post(
  "/register",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsedInput = registerSchema.safeParse(req.body);

      if (!parsedInput.success) {
        return res.status(400).json({
          error: "Données d’inscription invalides",
          details: z.treeifyError(parsedInput.error),
        });
      }

      const { email, firstName, lastName, password } = parsedInput.data;
      const normalizedEmail = email.toLowerCase();

      const existingUser = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });

      if (existingUser) {
        return res.status(409).json({
          error: "Un compte existe déjà avec cette adresse email",
        });
      }

      const hashedPassword = await argon2.hash(password);

      const createdUser = await prisma.user.create({
        data: {
          email: normalizedEmail,
          firstName,
          lastName,
          passwordHash: hashedPassword,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          role: true,
          isEmailVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return res.status(201).json({
        message: "Compte créé avec succès",
        user: createdUser,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return res.status(409).json({
          error: "Cette adresse email est déjà utilisée",
        });
      }

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        return res.status(404).json({
          error: "Ressource introuvable",
        });
      }

      return next(error);
    }
  },
);

export default router;
