import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import type { CreateUserRequestInput } from "../schemas/user-request.schema.js";

const REQUESTS_PAGE_SIZE = 10;

export class UserRequestService {
  async createRequest(input: CreateUserRequestInput) {
    return await prisma.userRequest.create({
      data: {
        name: input.name,
        email: input.email,
        subject: input.subject,
        message: input.message,
      },
    });
  }

  async getUserRequests(page: number) {
    const sanitizedPage = Math.max(1, page);
    const skip = (sanitizedPage - 1) * REQUESTS_PAGE_SIZE;

    return await prisma.userRequest.findMany({
      where: { deletedAt: null },
      skip,
      take: REQUESTS_PAGE_SIZE,
      orderBy: { createdAt: "desc" },
    });
  }

  async deleteRequest(id: string) {
    const result = await prisma.userRequest.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    });

    if (result.count === 0) {
      throw new AppError(
        404,
        "Demande utilisateur introuvable.",
        "USER_REQUEST_NOT_FOUND",
      );
    }
  }
}

export const userRequestService = new UserRequestService();
