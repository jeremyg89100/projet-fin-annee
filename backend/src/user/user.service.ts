import argon2 from "argon2";
import { prisma } from "../lib/prisma.js";
import { UpdatePasswordDto, UpdateProfileDto } from "../schemas/user.schema.js";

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
}
