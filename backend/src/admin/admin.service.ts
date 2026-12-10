import { Prisma, UserRole } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { revokeUser, unrevokeUser } from "../security/blacklist.service.js";
import { CreatePromoCodeInput, DevLogEntry } from "../schemas/admin.schema.js";

export function generateProductSlug(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);

  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "produit"}-${suffix}`;
}

export async function getUsers(page: number, limit: number) {
  const where = { deletedAt: null };
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "asc" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        role: true,
        isBanned: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data: users.map((db) => ({
      userId: db.id,
      nom: db.lastName,
      prenom: db.firstName,
      role: db.role,
      isBanned: db.isBanned,
    })),
    page,
    limit,
    total,
    totalPage: Math.ceil(total / limit),
  };
}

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
    totalPage: Math.ceil(total / limit),
  };
}

export async function getOrders(page: number, limit: number) {
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        totalAmount: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.order.count(),
  ]);

  return {
    data: orders.map((db) => ({
      orderId: db.id,
      order: db.orderNumber,
      client: db.customerName,
      prix: Number(db.totalAmount),
      status: db.status,
      createdAt: db.createdAt,
    })),
    page,
    limit,
    total,
    totalPage: Math.ceil(total / limit),
  };
}

export async function updateRole(id: string, role: UserRole) {
  try {
    const userUpdate = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        role: true,
      },
    });

    await revokeUser(id);

    return userUpdate;
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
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

const MAX_DEV_LOGS = 1000;
const LOG_FILE_PATH = path.resolve(process.cwd(), "log-dev.json");

let writeQueue: Promise<void> = Promise.resolve();

async function readRawLogs(): Promise<DevLogEntry[]> {
  try {
    const content = await fs.readFile(LOG_FILE_PATH, "utf-8");
    const parsed: unknown = JSON.parse(content);
    return Array.isArray(parsed) ? (parsed as DevLogEntry[]) : [];
  } catch {
    await fs.writeFile(LOG_FILE_PATH, "[]", "utf-8");
    return [];
  }
}

export async function getDevLogs(): Promise<DevLogEntry[]> {
  const logs = await readRawLogs();
  return [...logs].reverse();
}

export function addDevLog(params: Omit<DevLogEntry, "date">): Promise<void> {
  const entry: DevLogEntry = {
    date: new Date().toISOString(),
    ...params,
  };

  writeQueue = writeQueue
    .then(async () => {
      const logs = await readRawLogs();

      while (logs.length >= MAX_DEV_LOGS) {
        logs.shift();
      }
      logs.push(entry);
      await fs.writeFile(LOG_FILE_PATH, JSON.stringify(logs, null, 2), "utf-8");
    })
    .catch((err) => {
      console.error("[Dev-Log] Erreur d'écriture dans logger-dev.json :", err);
    });
  return writeQueue;
}

export async function ajoutCodePromo(input: CreatePromoCodeInput) {
  const now = new Date();
  // Actif seulement si on est déjà dans la période
  const isActive = input.startsAt <= now && now < input.expiresAt;
  return prisma.discount.create({
    data: { ...input, isActive },
  });
}

export async function getPromoCodes() {
  return prisma.discount.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      code: true,
      type: true,
      amount: true,
      startsAt: true,
      expiresAt: true,
      isActive: true,
      createdAt: true,
    },
  });
}

export const getPromoCode = getPromoCodes;
export async function deleteCodePromo(id: string) {
  return prisma.discount.delete({
    where: { id },
    select: { id: true, code: true },
  });
}

export async function syncDiscountStatus() {
  const now = new Date();

  await prisma.$transaction([
    prisma.discount.updateMany({
      where: {
        isActive: false,
        startsAt: { lte: now },
        expiresAt: { gt: now },
      },
      data: { isActive: true },
    }),
    prisma.discount.updateMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: { lte: now } }, { startsAt: { gt: now } }],
      },
      data: { isActive: false },
    }),
  ]);
}

/**
 * Inverse l'état de bannissement d'un utilisateur et met à jour la révocation de ses accès.
 * Retourne `null` si l'utilisateur n'existe pas.
 */
export async function toggleUserBan(userId: string) {
  try {
    // Récupère uniquement l'identifiant et l'état actuel
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isBanned: true },
    });

    if (!existingUser) {
      return null;
    }

    // Calcule le nouvel état de bannissement (bannir si non banni, débannir sinon)
    const nextBanStatus = !existingUser.isBanned;

    // Persiste le nouvel état en base de données
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { isBanned: nextBanStatus },
      select: {
        id: true,
        isBanned: true,
      },
    });

    // Révoque ou rétablit l'accès/les sessions de l'utilisateur
    if (nextBanStatus) {
      await revokeUser(userId);
    } else {
      await unrevokeUser(userId);
    }

    return updatedUser;
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      return null;
    }
    throw err;
  }
}