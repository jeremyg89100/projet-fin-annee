import { prisma } from "../lib/prisma.js";

export class UserService {
  static async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      omit: { passwordHash: true },
    });

    if (!user) {
      throw { status: 404, message: "Utilisateur introuvable." };
    }

    return user;
  }
}
