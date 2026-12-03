import { prisma } from "../lib/prisma.js";
import { UpdateProfileDto } from "../schemas/user.schema.js";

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
}
