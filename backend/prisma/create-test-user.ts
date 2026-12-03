import "dotenv/config";
import { prisma } from "../src/lib/prisma.js";
import argon2 from "argon2";
import jwt from "jsonwebtoken";

async function main() {
  const testEmail = "dev.test@coda.local";
  const rawPassword = "Password123!";

  const passwordHash = await argon2.hash(rawPassword);

  const user = await prisma.user.upsert({
    where: { email: testEmail },
    update: {
      passwordHash,
      isEmailVerified: true,
      is2FA: false,
      role: "ADMIN",
    },
    create: {
      email: testEmail,
      firstName: "Enzo",
      lastName: "DevTest",
      passwordHash,
      role: "ADMIN",
      isEmailVerified: true,
      is2FA: false,
    },
  });

  const jwtSecret = process.env.JWT_SECRET || "super-secret-key-dev";
  const token = jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    jwtSecret,
    { expiresIn: "7d" },
  );

  console.log("==================================================");
  console.log(" Utilisateur de test prêt !");
  console.log(`   ID       : ${user.id}`);
  console.log(`   Email    : ${user.email}`);
  console.log(`   Password : ${rawPassword}`);
  console.log(`   Rôle     : ${user.role}`);
  console.log(`   Vérifié  : ${user.isEmailVerified}`);
  console.log("==================================================");
  console.log(" Header d'autorisation pour Bruno / Postman :");
  console.log(`Bearer ${token}`);
  console.log("==================================================");
}

main()
  .catch((e) => {
    console.error(" Erreur lors de la création de l'utilisateur :", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
