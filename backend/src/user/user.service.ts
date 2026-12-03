import argon2 from "argon2";
import { prisma } from "../lib/prisma.js";
import {
  DeleteAccountDto,
  Toggle2FaDto,
  UpdatePasswordDto,
  UpdateProfileDto,
} from "../schemas/user.schema.js";

export class UserService {
  static async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      omit: { passwordHash: true },
    });

    if (!user || user.deletedAt !== null) {
      throw { status: 404, message: "Utilisateur introuvable." };
    }

    if (user.isBanned) {
      throw { status: 403, message: "Votre compte est banni." };
    }

    return user;
  }

  static async updateProfile(userId: string, dto: UpdateProfileDto) {
    await this.getProfile(userId);

    return await prisma.user.update({
      where: { id: userId },
      data: dto,
      omit: { passwordHash: true },
    });
  }

  static async updatePassword(userId: string, dto: UpdatePasswordDto) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (user?.deletedAt !== null) {
      throw { status: 404, message: "Utilisateur introuvable." };
    }

    if (user.isBanned) {
      throw { status: 403, message: "Votre compte est banni." };
    }

    if (!user.passwordHash) {
      throw {
        status: 400,
        message: "Ce compte ne possède pas de mot de passe à modifier.",
      };
    }

    const isPasswordValid = await argon2.verify(
      user.passwordHash,
      dto.oldPassword,
    );

    if (!isPasswordValid) {
      throw { status: 400, message: "Le mot de passe ne correspond pas" };
    }

    const newPassword = await argon2.hash(dto.newPassword);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPassword },
    });

    return { message: "Mot de passe mis à jour avec succès " };
  }

  static async toggle2fa(userId: string, dto: Toggle2FaDto) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.deletedAt !== null) {
      throw { status: 404, message: "Utilisateur introuvable." };
    }

    if (user.isBanned) {
      throw { status: 403, message: "Votre compte est banni." };
    }

    if (!user.passwordHash) {
      throw {
        status: 400,
        message: "Ce compte ne possède pas de mot de passe.",
      };
    }

    const isPasswordValid = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw { status: 400, message: "Mot de passe incorrect." };
    }

    const COOLDOWN_MS = 15 * 60 * 1000;

    if (user.last2FAChangedAt) {
      const timePassed = Date.now() - user.last2FAChangedAt.getTime();

      if (timePassed < COOLDOWN_MS) {
        const remainingMinutes = Math.ceil((COOLDOWN_MS - timePassed) / 60000);
        throw {
          status: 429,
          message: `Veuillez attendre ${remainingMinutes} minutes avant de modifier la double authentification à nouveau.`,
        };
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
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.deletedAt !== null) {
      throw { status: 404, message: "Utilisateur introuvable." };
    }

    if (user.isBanned) {
      throw { status: 403, message: "Votre compte est banni." };
    }

    if (!user.passwordHash) {
      throw {
        status: 400,
        message: "Ce compte ne possède pas de mot de passe.",
      };
    }

    const isPasswordValid = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw { status: 400, message: "Mot de passe incorrect." };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() },
    });

    return { message: "Compte supprimé avec succès !" };
  }
}
