import { prisma } from '../lib/prisma.js';

export interface UserProfileData {
  email: string;
  firstName: string;
  lastName: string;
}

export class UserService {
  async findUserProfileById(authenticatedUserId: string): Promise<UserProfileData | null> {
    return prisma.user.findUnique({
      where: { id: authenticatedUserId },
      select: {
        email: true,
        firstName: true,
        lastName: true,
      },
    });
  }
}