import { prisma } from "../lib/prisma.js";

export async function getProducts(page: number, limit: number) {
    const [products, total] = await Promise.all([
        prisma.product.findMany({
            skip: (page -1) * limit,
            take: limit,
            orderBy: {id: "asc"},
            select: {
                id: true,
                name: true,
                currentPrice: true,
            },
        }),
        prisma.product.count(),
    ]);

    return {
        data: products.map((db) => ({
            productId: db.id,
            nom: db.name,
            prix: db.currentPrice,
        })),
        page,
        limit,
        total,
        totalPage: Math.ceil(total/limit),
    };
}

export async function getProductById(id: string) {
    return prisma.product.findUnique({
        where: { id },
        select: {
            name: true,
            currentPrice: true,
            imageUrl: true,
            description: true,
            stockQuantity: true,
        },
    });
}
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