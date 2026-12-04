import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
console.log("FICHIER PRISMA CHARGÉ");
console.log(
  "DATABASE_URL chargée :",
  !!process.env.DATABASE_URL
);
const globalForPrisma = globalThis as unknown as {
  prismaInstance: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prismaInstance ??
  
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaInstance = prisma;
}
