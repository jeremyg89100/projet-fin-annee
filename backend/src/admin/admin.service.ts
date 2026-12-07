import { Prisma } from "../generated/prisma/client.js";
import { UserRole } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";

export async function getUsers(page: number, limit: number) {
    const [users, total] = await Promise.all([
        prisma.user.findMany({
            skip: (page - 1) * limit,
            take: limit,
            orderBy: {id: "asc"},
            select: {
                id: true,
                firstName: true,
                lastName: true,
                role: true,
            },
        }),
        prisma.user.count(),
    ]);

    return {
        data: users.map((db) => ({
            userId: db.id,
            nom: db.lastName,
            prenom: db.firstName,
            role: db.role,
        })),
        page,
        limit,
        total,
        totalPage: Math.ceil(total/limit),
    };
}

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

export async function getOrders(page: number, limit: number) {
    const [orders, total] = await Promise.all([
        prisma.order.findMany({
            skip: (page - 1) * limit,
            take: limit,
            orderBy: {id: "asc"},
            select: {
                id: true,
                orderNumber: true,
                totalAmount: true,
            },
        }),
        prisma.order.count(),
    ]);
    return {
        data: orders.map((db) => ({
            orderId: db.id,
            order: db.orderNumber,
            prix: db.totalAmount,
        })),
        page,
        limit,
        total,
        totalPage: Math.ceil(total/limit),
    }    
}

export async function updateRole(id: string, role: UserRole) {
    try {
        return await prisma.user.update({
            where: {id},
            data: {role},
            select: {
                id: true,
                role: true,
            },
        });
    } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code == "P2025") {
            return null;
        }
        throw err;
    }
}

export async function postProduct(data: Prisma.ProductCreateInput) {
    return prisma.product.create({
        data,
        select: {
            id: true,
            name: true,
            description: true,
            imageUrl: true,
            stockQuantity: true,
            currentPrice: true,
        },
    });
}

export async function getUserRole(userId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  return user?.role ?? null;
}
