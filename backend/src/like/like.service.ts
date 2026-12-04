import { prisma } from "../lib/prisma.js";

export class LikeServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function toggleProductLike(userId: string, productId: string) {
  const existingProduct = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });

  if (!existingProduct) {
    throw new LikeServiceError("Produit introuvable.", 404);
  }

  const existingLike = await prisma.like.findUnique({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
    select: { id: true },
  });

  if (existingLike) {
    await prisma.like.delete({
      where: { id: existingLike.id },
    });

    const totalLikes = await prisma.like.count({
      where: { productId },
    });

    return {
      productId,
      liked: false,
      likesCount: totalLikes,
    };
  }

  await prisma.like.create({
    data: {
      userId,
      productId,
    },
  });

  const totalLikes = await prisma.like.count({
    where: { productId },
  });

  return {
    productId,
    liked: true,
    likesCount: totalLikes,
  };
}