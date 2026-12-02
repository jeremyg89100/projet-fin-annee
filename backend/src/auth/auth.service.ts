import crypto from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { sendVerificationEmail } from "../services/email.service.js";
import { verificationEmailQueue } from "../queues/checkEmail.queue.js";
import argon2 from "argon2";

export interface ChallengeResult {
  success: boolean;
  message?: string;
  userId?: string;
}

export interface RegisterParams {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
}

export class AuthService {
  static async register(data: RegisterParams) {
    const normalizedEmail = data.email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existingUser) {
      throw new Error("Un compte existe déjà avec cette adresse email");
    }

    const hashedPassword = await argon2.hash(data.password);

    const createdUser = await prisma.user.create({
      data: {
        email: normalizedEmail,
        firstName: data.firstName,
        lastName: data.lastName,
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
      },
    });

    await AuthService.createChallenge(createdUser.id, createdUser.email);

    return createdUser;
  }

  static async createChallenge(
    userId: string,
    userEmail: string,
  ): Promise<ChallengeResult> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(
        `[Double authentification] Utilisateur avec l'ID "${userId}" introuvable.`,
      );
    }

    const rawToken = crypto.randomBytes(32).toString("hex");

    const codeHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.twoFactorChallenge.create({
      data: {
        userId,
        codeHash,
        expiresAt,
      },
    });

    const baseUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";
    const verificationUrl = `${baseUrl}/verify-2fa?token=${rawToken}`;

    await sendVerificationEmail({
      nom: user.lastName,
      prenom: user.firstName,
      email: userEmail,
      tokenOrCode: verificationUrl,
    });

    return { success: true };
  }

  static async verifyChallenge(rawToken: string): Promise<ChallengeResult> {
    const codeHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    const challenge = await prisma.twoFactorChallenge.findFirst({
      where: {
        codeHash: codeHash,
        usedAt: null,
        expiresAt: {
          // gt -> greater than -> expiresAt > new Date()
          gt: new Date(),
        },
      },
    });

    if (!challenge) {
      throw new Error("Lien de vérification invalide ou expiré.");
    }

    await prisma.twoFactorChallenge.update({
      where: { id: challenge.id },
      data: { usedAt: new Date() },
    });

    await prisma.user.update({
      where: { id: challenge.userId },
      data: { isEmailVerified: true },
    });

    return {
      success: true,
      userId: challenge.userId,
    };
  }
}
