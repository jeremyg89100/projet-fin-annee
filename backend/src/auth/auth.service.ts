import crypto from "node:crypto";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import { verificationEmailQueue } from "../queues/checkEmail.queue.js";

export interface ChallengeResult {
  success: boolean;
  message?: string;
  userId?: string;
  token?: string;
}

export interface RegisterParams {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
}

export interface LoginParams {
  email: string;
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

    await AuthService.createChallenge(createdUser.id);

    return createdUser;
  }

  static async login({ email, password }: LoginParams) {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user?.passwordHash || user.deletedAt !== null) {
      throw new Error("INVALID_CREDENTIALS");
    }

    const isPasswordValid = await argon2.verify(user.passwordHash, password);

    if (!isPasswordValid) {
      throw new Error("INVALID_CREDENTIALS");
    }

    if (!user.isEmailVerified) {
      throw new Error("EMAIL_NOT_VERIFIED");
    }

    if (user.isBanned) {
      throw new Error("USER_BANNED");
    }

    if (user.is2FA) {
      await AuthService.createCodeChallenge(user.id);

      return {
        requires2FA: true as const,
        userId: user.id,
      };
    }

    const secret = process.env.JWT_SECRET ?? "super-secret-key-dev";
    const token = jwt.sign({ userId: user.id, role: user.role }, secret, {
      expiresIn: "24h",
    });

    return {
      requires2FA: false as const,
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    };
  }

  static async logout(userId: string) {
    try {
      await prisma.accessLog.create({
        data: {
          userId,
          type: "LOGOUT",
        },
      });
    } catch (logError) {
      console.error(
        "[auth.service.logout] Impossible d'enregistrer l'AccessLog :",
        logError,
      );
    }

    return { success: true };
  }

  static async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      omit: { passwordHash: true },
    });

    if (!user || user.deletedAt !== null) {
      throw new Error("USER_NOT_FOUND");
    }

    if (user.isBanned) {
      throw new Error("USER_BANNED");
    }

    return user;
  }

  static async createChallenge(
    userId: string,
    path: string = "/verify-2fa",
    jobType: "REGISTER" | "FORGOT_PASSWORD" = "REGISTER",
  ): Promise<ChallengeResult> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(`Utilisateur avec l'ID "${userId}" introuvable.`);
    }

    const rawToken = crypto.randomBytes(32).toString("hex");

    const codeHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.twoFactorChallenge.create({
      data: {
        userId,
        codeHash,
        expiresAt,
      },
    });

    const baseUrl = process.env.FRONTEND_URL ?? "http://127.0.0.1:5173";
    const verificationUrl = `${baseUrl}${path}?token=${rawToken}`;

    try {
      const jobName =
        jobType === "FORGOT_PASSWORD"
          ? "send-reset-password-email"
          : "send-verification-email";

      await verificationEmailQueue.add(jobName, {
        recipientEmail: user.email,
        nom: user.lastName,
        prenom: user.firstName,
        tokenOrCode: verificationUrl,
        type: jobType,
      });
    } catch (queueError) {
      console.error("[ AuthService ] Erreur BullMQ :", queueError);
    }

    return { success: true };
  }

  static async verifyChallenge(rawToken: string): Promise<ChallengeResult> {
    const codeHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    const challenge = await prisma.twoFactorChallenge.findFirst({
      where: {
        codeHash: codeHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!challenge) {
      throw new Error("Lien de vérification invalide ou expiré ");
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

  static async createCodeChallenge(userId: string): Promise<ChallengeResult> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(`Utilisateur avec l'ID "${userId}" introuvable `);
    }

    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const codeHash = crypto.createHash("sha256").update(otpCode).digest("hex");
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.twoFactorChallenge.create({
      data: {
        userId,
        codeHash,
        expiresAt,
      },
    });

    try {
      await verificationEmailQueue.add("send-verification-email", {
        recipientEmail: user.email,
        nom: user.lastName,
        prenom: user.firstName,
        tokenOrCode: otpCode,
        type: "2FA",
      });
    } catch (queueError) {
      console.error("[ AuthService ] Erreur BullMQ :", queueError);
    }

    return { success: true };
  }

  static async resendVerificationEmail(
    email: string,
  ): Promise<ChallengeResult> {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        isEmailVerified: true,
      },
    });

    if (!user || user.isEmailVerified) {
      return { success: true };
    }

    return await AuthService.createChallenge(user.id);
  }

  static async verifyCodeChallenge(
    userId: string,
    code: string,
  ): Promise<ChallengeResult> {
    const codeHash = crypto.createHash("sha256").update(code).digest("hex");

    const challenge = await prisma.twoFactorChallenge.findFirst({
      where: {
        userId,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!challenge) {
      throw new Error("Code de vérification expiré ou introuvable ");
    }

    if (challenge.attempts >= 5) {
      await prisma.twoFactorChallenge.update({
        where: { id: challenge.id },
        data: { usedAt: new Date() },
      });
      throw new Error(
        "Nombre maximal de tentatives atteint, demandez un nouveau code ",
      );
    }

    if (challenge.codeHash !== codeHash) {
      await prisma.twoFactorChallenge.update({
        where: { id: challenge.id },
        data: { attempts: challenge.attempts + 1 },
      });
      throw new Error(
        `Code incorrect, il vous reste ${4 - challenge.attempts} tentatives`,
      );
    }

    await prisma.twoFactorChallenge.update({
      where: { id: challenge.id },
      data: { usedAt: new Date() },
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.deletedAt !== null) {
      throw new Error("Utilisateur non trouvé ");
    }

    if (user.isBanned) {
      throw new Error("USER_BANNED");
    }

    const secret = process.env.JWT_SECRET ?? "super-secret-key-dev";
    const token = jwt.sign({ userId: user.id, role: user.role }, secret, {
      expiresIn: "24h",
    });

    return {
      success: true,
      userId: user.id,
      token,
    };
  }

  static async forgotPassword(email: string) {
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!existingUser || existingUser.deletedAt !== null) {
      return { success: true };
    }

    return await AuthService.createChallenge(
      existingUser.id,
      "/reset-password",
      "FORGOT_PASSWORD",
    );
  }

  static async resetPassword(token: string, newPassword: string) {
    const codeHash = crypto.createHash("sha256").update(token).digest("hex");

    const challenge = await prisma.twoFactorChallenge.findFirst({
      where: {
        codeHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!challenge) {
      throw new Error("INVALID_OR_EXPIRED_TOKEN");
    }

    await prisma.twoFactorChallenge.update({
      where: { id: challenge.id },
      data: { usedAt: new Date() },
    });

    const hashedPassword = await argon2.hash(newPassword);

    await prisma.user.update({
      where: { id: challenge.userId },
      data: { passwordHash: hashedPassword },
    });

    return { success: true };
  }
}
