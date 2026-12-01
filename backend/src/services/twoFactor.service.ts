import crypto from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { sendVerificationEmail } from "./email.service.js";

export interface CreateChallengeResult {
  success: boolean;
  challengeId?: string;
}

export class TwoFactorService {
  static async createChallenge(
    userId: string,
    userEmail: string,
  ): Promise<CreateChallengeResult> {
    const rawToken = crypto.randomBytes(32).toString("hex");

    const codeHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const challenge = await prisma.twoFactorChallenge.create({
      data: {
        userId,
        codeHash,
        expiresAt,
      },
    });

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) {
      throw new Error(
        `[Double authentification] Utilisateur avec l'ID "${userId}" introuvable.`,
      );
    }

    const baseUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";
    const verificationUrl = `${baseUrl}/verify-2fa?token=${rawToken}`;

    await sendVerificationEmail({
      nom: user.lastName,
      prenom: user.firstName,
      email: userEmail,
      tokenOrCode: verificationUrl,
    });

    return {
      success: true,
      challengeId: challenge?.id,
    };
  }
}
