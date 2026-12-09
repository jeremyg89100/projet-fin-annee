import { Prisma } from "../generated/prisma/client.js";
import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";

export async function toggleProductLike(userId: string, productId: string) {
  const existingProduct = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });

  if (!existingProduct) {
    throw new AppError(404, "Produit introuvable.", "PRODUCT_NOT_FOUND");
  }

  const deleted = await prisma.like.deleteMany({
    where: { userId, productId },
  });

  let liked = false;

  if (deleted.count === 0) {
    try {
      await prisma.like.create({
        data: { userId, productId },
      });
    } catch (error) {
      const isAlreadyLiked =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";

      if (!isAlreadyLiked) {
        throw error;
      }
    }
    liked = true;
  }

  const totalLikes = await prisma.like.count({
    where: { productId },
  });

  return {
    productId,
    liked,
    likesCount: totalLikes,
  };
}
