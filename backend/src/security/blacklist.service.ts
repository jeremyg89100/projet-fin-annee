import { redis } from "../lib/redis.js";

const USER_REVOCATION_PREFIX = "blacklist:user:";

// On prend la durée max d'un jeton
export const JWT_EXPIRATION_SECONDS = 24 * 60 * 60;

export async function revokeUser(userId: string): Promise<void> {
  // On blacklist le user par son userId le temps max de vie d'un jeton et après ca s'autodétruit
  await redis.set(
    `${USER_REVOCATION_PREFIX}${userId}`,
    "1",
    "EX",
    JWT_EXPIRATION_SECONDS,
  );
}

// Pour deban au cas ou
export async function unrevokeUser(userId: string): Promise<void> {
  await redis.del(`${USER_REVOCATION_PREFIX}${userId}`);
}

export async function isUserRevoked(userId: string): Promise<boolean> {
  const exists = await redis.exists(`${USER_REVOCATION_PREFIX}${userId}`);
  return exists === 1;
}
