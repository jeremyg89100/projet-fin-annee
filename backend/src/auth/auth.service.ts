import crypto from "node:crypto";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../lib/errors.js";
import { verificationEmailQueue } from "../queues/checkEmail.queue.js";
import type {
  ChallengeResult,
  LoginInput,
  RegisterInput,
} from "../schemas/auth.schema.js";
import { env } from "../config/env.js";
import { revokeToken, revokeUser } from "../security/blacklist.service.js";

// On fait une fonction d'aide qui compare deux hash sécuriser en temps
export function hashesMatch(
  storedHash: string,
  candidateHash: string,
): boolean {
  if (storedHash.length !== candidateHash.length) {
    return false;
  }

  const storedBuffer = Buffer.from(storedHash, "hex");
  const candidateBuffer = Buffer.from(candidateHash, "hex");

  if (storedBuffer.length !== candidateBuffer.length) {
    return false;
  }

  // Permet de vérifier l'égalité en protègeant le temps de réponse qui peut servir d'indice d'attaque
  return crypto.timingSafeEqual(storedBuffer, candidateBuffer);
}

export async function register(data: RegisterInput) {
  const normalizedEmail = data.email.trim().toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError(
      409,
      "Cette adresse email est déjà utilisée",
      "EMAIL_ALREADY_USED",
    );
  }

  const hashedPassword = await argon2.hash(data.password);

  let createdUser;
  try {
    createdUser = await prisma.user.create({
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
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        409,
        "Cette adresse email est déjà utilisée",
        "EMAIL_ALREADY_USED",
      );
    }
    throw error;
  }

  await createChallenge(createdUser.id);

  return createdUser;
}

export async function login({ email, password }: LoginInput) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user?.passwordHash || user.deletedAt) {
    throw new AppError(
      401,
      "Email ou mot de passe incorrect",
      "INVALID_CREDENTIALS",
    );
  }

  const isPasswordValid = await argon2.verify(user.passwordHash, password);

  if (!isPasswordValid) {
    throw new AppError(
      401,
      "Email ou mot de passe incorrect",
      "INVALID_CREDENTIALS",
    );
  }

  if (!user.isEmailVerified) {
    throw new AppError(
      403,
      "Veuillez vérifier votre adresse email avant de vous connecter",
      "EMAIL_NOT_VERIFIED",
    );
  }

  if (user.isBanned) {
    throw new AppError(403, "Votre compte a été suspendu", "USER_BANNED");
  }

  if (user.is2FA) {
    await createCodeChallenge(user.id);

    return {
      requires2FA: true as const,
      userId: user.id,
    };
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: "24h",
    jwtid: crypto.randomUUID(),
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

export async function logout(userId: string, token?: string) {
  if (token) {
    await revokeToken(token);
  }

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

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    omit: { passwordHash: true },
  });

  if (!user || user.deletedAt) {
    throw new AppError(404, "Utilisateur non trouvé", "USER_NOT_FOUND");
  }

  if (user.isBanned) {
    throw new AppError(403, "Votre compte a été suspendu", "USER_BANNED");
  }

  return user;
}

export async function createChallenge(
  userId: string,
  path: string = "/verify-2fa",
  jobType: "REGISTER" | "FORGOT_PASSWORD" = "REGISTER",
): Promise<ChallengeResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user || user.deletedAt) {
    throw new AppError(404, "Utilisateur non trouvé", "USER_NOT_FOUND");
  }

  const purpose =
    jobType === "FORGOT_PASSWORD" ? "PASSWORD_RESET" : "EMAIL_VERIFICATION";

  const rawToken = crypto.randomBytes(32).toString("hex");
  const codeHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.twoFactorChallenge.updateMany({
    where: { userId, purpose, usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.twoFactorChallenge.create({
    data: {
      userId,
      purpose,
      codeHash,
      expiresAt,
    },
  });

  const baseUrl = env.FRONTEND_URL;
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
    console.error("[auth.service] Erreur BullMQ :", queueError);
  }

  return { success: true };
}

export async function verifyChallenge(
  rawToken: string,
): Promise<ChallengeResult> {
  const codeHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  // On passe en transaction pour rollback et s'assurer que tout le flux soit utilisé jusqu'au bout ou on rollback
  const userId = await prisma.$transaction(async (tx) => {
    const challenge = await tx.twoFactorChallenge.findFirst({
      where: {
        codeHash,
        purpose: "EMAIL_VERIFICATION",
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!challenge) {
      throw new AppError(
        400,
        "Lien de vérification invalide ou expiré",
        "INVALID_OR_EXPIRED_TOKEN",
      );
    }

    const consumed = await tx.twoFactorChallenge.updateMany({
      where: { id: challenge.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    if (consumed.count === 0) {
      throw new AppError(
        400,
        "Lien de vérification invalide ou expiré",
        "INVALID_OR_EXPIRED_TOKEN",
      );
    }

    await tx.user.update({
      where: { id: challenge.userId },
      data: { isEmailVerified: true },
    });

    return challenge.userId;
  });

  return {
    success: true,
    userId,
  };
}

export async function createCodeChallenge(
  userId: string,
): Promise<ChallengeResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user || user.deletedAt) {
    throw new AppError(404, "Utilisateur non trouvé", "USER_NOT_FOUND");
  }

  if (user.isBanned) {
    throw new AppError(403, "Votre compte a été suspendu", "USER_BANNED");
  }

  const otpCode = crypto.randomInt(100000, 1000000).toString();
  const codeHash = crypto.createHash("sha256").update(otpCode).digest("hex");
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  // On invalide les anciens mails liés à la personne s'ils sont inutilisés
  await prisma.twoFactorChallenge.updateMany({
    where: { userId, purpose: "TWO_FACTOR_OTP", usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.twoFactorChallenge.create({
    data: {
      userId,
      purpose: "TWO_FACTOR_OTP",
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
    console.error("[auth.service] Erreur BullMQ :", queueError);
  }

  return { success: true };
}

export async function resendVerificationEmail(
  email: string,
): Promise<ChallengeResult> {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      isEmailVerified: true,
      deletedAt: true,
      isBanned: true,
    },
  });

  if (!user || user.deletedAt || user.isEmailVerified || user.isBanned) {
    return { success: true };
  }

  return await createChallenge(user.id);
}

export async function verifyCodeChallenge(
  userId: string,
  code: string,
): Promise<ChallengeResult> {
  const codeHash = crypto.createHash("sha256").update(code).digest("hex");

  const challenge = await prisma.twoFactorChallenge.findFirst({
    where: {
      userId,
      purpose: "TWO_FACTOR_OTP",
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!challenge) {
    throw new AppError(
      400,
      "Code de vérification expiré ou introuvable",
      "INVALID_OR_EXPIRED_CODE",
    );
  }

  if (challenge.attempts >= 5) {
    await prisma.twoFactorChallenge.update({
      where: { id: challenge.id },
      data: { usedAt: new Date() },
    });
    throw new AppError(
      429,
      "Nombre maximal de tentatives atteint, demandez un nouveau code",
      "TOO_MANY_ATTEMPTS",
    );
  }

  // Si l'utilisateur ne renvoie pas le bon code par rapport à celui reçu en mail
  if (!hashesMatch(challenge.codeHash, codeHash)) {
    const nextAttempts = challenge.attempts + 1;
    const hasReachedMaxAttempts = nextAttempts >= 5;

    const updateData: { attempts: number; usedAt?: Date } = {
      attempts: nextAttempts,
    };

    // Si on a atteint la quantité max d'essais on invalide le code
    if (hasReachedMaxAttempts) {
      updateData.usedAt = new Date();
    }

    await prisma.twoFactorChallenge.update({
      where: { id: challenge.id },
      data: updateData,
    });

    const remaining = 5 - nextAttempts;
    if (remaining > 0) {
      throw new AppError(
        400,
        `Code incorrect, il vous reste ${remaining} tentatives`,
        "INVALID_CODE",
      );
    }

    throw new AppError(
      429,
      "Nombre maximal de tentatives atteint, demandez un nouveau code",
      "TOO_MANY_ATTEMPTS",
    );
  }

  const consumed = await prisma.twoFactorChallenge.updateMany({
    where: { id: challenge.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  if (consumed.count === 0) {
    throw new AppError(
      400,
      "Code de vérification expiré ou déjà utilisé",
      "INVALID_OR_EXPIRED_CODE",
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user || user.deletedAt) {
    throw new AppError(404, "Utilisateur non trouvé", "USER_NOT_FOUND");
  }

  if (user.isBanned) {
    throw new AppError(403, "Votre compte a été suspendu", "USER_BANNED");
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: "24h",
    jwtid: crypto.randomUUID(),
  });

  return {
    success: true,
    userId: user.id,
    token,
  };
}

export async function forgotPassword(email: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!existingUser || existingUser.deletedAt || existingUser.isBanned) {
    return { success: true };
  }

  return await createChallenge(
    existingUser.id,
    "/reset-password",
    "FORGOT_PASSWORD",
  );
}

export async function resetPassword(token: string, newPassword: string) {
  const codeHash = crypto.createHash("sha256").update(token).digest("hex");

  const challenge = await prisma.twoFactorChallenge.findFirst({
    where: {
      codeHash,
      purpose: "PASSWORD_RESET",
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: {
      user: { select: { deletedAt: true, isBanned: true } },
    },
  });

  if (!challenge || challenge.user.deletedAt || challenge.user.isBanned) {
    throw new AppError(
      400,
      "Lien invalide ou expiré",
      "INVALID_OR_EXPIRED_TOKEN",
    );
  }

  const hashedPassword = await argon2.hash(newPassword);

  // On passe par une transaction comme ca si on a un problème on rollback
  await prisma.$transaction(async (tx) => {
    const consumed = await tx.twoFactorChallenge.updateMany({
      where: { id: challenge.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    if (consumed.count === 0) {
      throw new AppError(
        400,
        "Lien invalide ou expiré",
        "INVALID_OR_EXPIRED_TOKEN",
      );
    }

    await tx.user.update({
      where: { id: challenge.userId },
      data: { passwordHash: hashedPassword },
    });
  });

  await revokeUser(challenge.userId);

  return { success: true };
}
