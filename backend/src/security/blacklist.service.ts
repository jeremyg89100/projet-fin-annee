import crypto from "node:crypto";
import { redis } from "../lib/redis.js";

const USER_REVOCATION_PREFIX = "blacklist:user:";
const TOKEN_REVOCATION_PREFIX = "blacklist:token:";

// Durée max d'un jeton (24h)
export const JWT_EXPIRATION_SECONDS = 24 * 60 * 60;

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// on invalide tous les jetons émis avant maintenant pour la durée max du temps de vie d'un jeton
export async function revokeUser(userId: string): Promise<void> {
  const nowSeconds = Math.floor(Date.now() / 1000);
  await redis.set(
    `${USER_REVOCATION_PREFIX}${userId}`,
    String(nowSeconds),
    "EX",
    JWT_EXPIRATION_SECONDS,
  );
}

// Pour déban au cas où ca peut être pas mal
export async function unrevokeUser(userId: string): Promise<void> {
  await redis.del(`${USER_REVOCATION_PREFIX}${userId}`);
}

// quand on logout on invalide directement le token qu'on utilise et juste lui
export async function revokeToken(token: string): Promise<void> {
  await redis.set(
    `${TOKEN_REVOCATION_PREFIX}${hashToken(token)}`,
    "1",
    "EX",
    JWT_EXPIRATION_SECONDS,
  );
}

// on verifie si le jeton a été blacklister que ce soit par révocation ou logout
export async function isTokenRevoked(
  userId: string,
  token: string,
  tokenIssuedAt?: number,
): Promise<boolean> {
  const [revokedAtRaw, tokenBlacklisted] = await redis.mget(
    `${USER_REVOCATION_PREFIX}${userId}`,
    `${TOKEN_REVOCATION_PREFIX}${hashToken(token)}`,
  );

  // le token a été révoquer par logout
  if (tokenBlacklisted) {
    return true;
  }

  // l'utilisateur est révoquer après la création du jeton
  if (revokedAtRaw && tokenIssuedAt !== undefined) {
    const revokedAt = Number(revokedAtRaw);
    if (tokenIssuedAt <= revokedAt) {
      return true;
    }
  }

  return false;
}
