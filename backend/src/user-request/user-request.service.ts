import { prisma } from "../lib/prisma.js";
import { CreateUserRequestInput } from "../schemas/user-request.schema.js";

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
      omit: { email: true },
    });
  }

  async deleteRequest(id: string) {
    const existing = await prisma.userRequest.findFirst({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new Error("USER_REQUEST_NOT_FOUND");
    }

    return await prisma.userRequest.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

export const userRequestService = new UserRequestService();
