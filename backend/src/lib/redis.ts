import { Redis } from "ioredis";

function createRedisClient(): Redis {
  if (process.env.REDIS_URL) {
    return new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: false,
    });
  }

  return new Redis({
    host: (process.env.REDIS_HOST ?? "127.0.0.1").trim(),
    port: Number(process.env.REDIS_PORT ?? 6379),
    password: process.env.REDIS_PASSWORD?.trim() || undefined,
    maxRetriesPerRequest: 3,
    enableReadyCheck: false,
  });
}

export const redis = createRedisClient();

redis.on("error", (err) => {
  if (process.env.NODE_ENV !== "test") {
    console.error("[Redis] Erreur de connexion :", err.message);
  }
});
