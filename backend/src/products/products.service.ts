import { prisma } from "../lib/prisma.js";

export async function getProducts(page: number, limit: number) {
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "asc" },
      select: {
        id: true,
        name: true,
        currentPrice: true,
        _count: {
          select: { likes: true },
        },
      },
    }),
    prisma.product.count(),
  ]);

  return {
    data: products.map((product) => ({
      productId: product.id,
      nom: product.name,
      prix: product.currentPrice,
      likesCount: product._count.likes,
    })),
    page,
    limit,
    total,
    totalPage: Math.ceil(total / limit),
  };
}

export async function getProductById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      name: true,
      currentPrice: true,
      imageUrl: true,
      description: true,
      stockQuantity: true,
      _count: {
        select: { likes: true },
      },
    },
  });

  if (!product) {
    return null;
  }

  return {
    name: product.name,
    currentPrice: product.currentPrice,
    imageUrl: product.imageUrl,
    description: product.description,
    stockQuantity: product.stockQuantity,
    likesCount: product._count.likes,
  };

export async function updateProduct(
    id: string,
    data: {
        name: string;
        currentPrice: number;
        description: string | null;
        stockQuantity: number;
    }
) {
    return prisma.product.update({
        where: { id },
        data: {
            name: data.name,
            currentPrice: data.currentPrice,
            description: data.description,
            stockQuantity: data.stockQuantity,
        },
        select: {
            id: true,
            name: true,
            currentPrice: true,
            description: true,
            stockQuantity: true,
            imageUrl: true,
        },
    });
  }
}
