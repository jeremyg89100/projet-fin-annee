import argon2 from "argon2";
import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import type {
  DeleteAccountDto,
  Toggle2FaDto,
  UpdatePasswordDto,
  UpdateProfileDto,
  ValidateUserOptions,
} from "../schemas/user.schema.js";
import { revokeUser } from "../security/blacklist.service.js";

export class UserService {
  private static async getValidUser(
    userId: string,
    options: ValidateUserOptions = {},
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.deletedAt !== null) {
      throw new AppError(404, "Utilisateur introuvable.", "USER_NOT_FOUND");
    }

    if (user.isBanned) {
      throw new AppError(403, "Votre compte est banni.", "USER_BANNED");
    }

    if (options.requirePasswordHash && !user.passwordHash) {
      throw new AppError(
        400,
        "Ce compte ne possède pas de mot de passe.",
        "NO_PASSWORD_SET",
      );
    }

    return user;
  }

  static async getProfile(userId: string) {
    const user = await this.getValidUser(userId);
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  static async updateProfile(userId: string, dto: UpdateProfileDto) {
    await this.getValidUser(userId);

    return await prisma.user.update({
      where: { id: userId },
      data: dto,
      omit: { passwordHash: true },
    });
  }

  static async updatePassword(userId: string, dto: UpdatePasswordDto) {
    const user = await this.getValidUser(userId, {
      requirePasswordHash: true,
    });

    const isPasswordValid = await argon2.verify(
      user.passwordHash!,
      dto.oldPassword,
    );

    if (!isPasswordValid) {
      throw new AppError(
        400,
        "L’ancien mot de passe est incorrect.",
        "INVALID_PASSWORD",
      );
    }

    const newPasswordHash = await argon2.hash(dto.newPassword);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    await revokeUser(userId);

    return { message: "Mot de passe mis à jour avec succès." };
  }

  static async toggle2fa(userId: string, dto: Toggle2FaDto) {
    const user = await this.getValidUser(userId, {
      requirePasswordHash: true,
    });

    const isPasswordValid = await argon2.verify(
      user.passwordHash!,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new AppError(400, "Mot de passe incorrect.", "INVALID_PASSWORD");
    }

    const COOLDOWN_MS = 15 * 60 * 1000;

    if (user.last2FAChangedAt) {
      const timePassed = Date.now() - user.last2FAChangedAt.getTime();

      if (timePassed < COOLDOWN_MS) {
        const remainingMinutes = Math.ceil((COOLDOWN_MS - timePassed) / 60000);
        throw new AppError(
          429,
          `Veuillez attendre ${remainingMinutes} minutes avant de pouvoir modifier la double authentification à nouveau.`,
          "TWO_FACTOR_COOLDOWN",
        );
      }
    }

    const new2FAState = !user.is2FA;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        is2FA: new2FAState,
        last2FAChangedAt: new Date(),
      },
      select: {
        is2FA: true,
        last2FAChangedAt: true,
      },
    });

    return {
      message: new2FAState
        ? "2FA activée avec succès."
        : "2FA désactivée avec succès.",
      is2FA: updatedUser.is2FA,
    };
  }

  static async remove(userId: string, dto: DeleteAccountDto) {
    const user = await this.getValidUser(userId, {
      requirePasswordHash: true,
    });

    const isPasswordValid = await argon2.verify(
      user.passwordHash!,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new AppError(400, "Mot de passe incorrect.", "INVALID_PASSWORD");
    }

    const now = new Date();
    const datePart = `${String(now.getDate()).padStart(2, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${now.getFullYear()}`;
    const archivedEmail =
      `${user.email}_deleted_${datePart}_${Date.now()}`.slice(0, 320);

    await prisma.user.update({
      where: { id: userId },
      data: {
        email: archivedEmail,
        deletedAt: now,
      },
    });

    await revokeUser(userId);

    return { message: "Compte supprimé avec succès !" };
  }
}
