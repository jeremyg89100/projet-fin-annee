import { z } from "zod";
import { Router, Request, Response, NextFunction } from "express";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { registerSchema } from "../../schemas/auth.schema.js";
import { verificationEmailQueue } from "../../queues/checkEmail.queue.js";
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

      // 1. Création de l'utilisateur en base d'abord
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

      // Préparation du lien de vérification (à adapter si vous générez un token dédié)
      const appBaseUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
      const verificationUrl = `${appBaseUrl}/api/auth/verify-email?userId=${encodeURIComponent(createdUser.id)}`;

      // Ajout non bloquant dans la file BullMQ après création de createdUser
      try {
        await verificationEmailQueue.add("send-verification-email", {
          recipientEmail: createdUser.email,
          nom: createdUser.lastName,
          prenom: createdUser.firstName,
          tokenOrCode: verificationUrl,
        });
      } catch (queueError) {
        console.error(
          "[register] Impossible d’ajouter l’e-mail à la file BullMQ :",
          queueError,
        );
      }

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