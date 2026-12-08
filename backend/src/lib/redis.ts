// src/lib/redis.ts
import { Redis } from "ioredis";

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";

export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

redis.on("error", (err) => {
  if (process.env.NODE_ENV !== "test") {
    console.error("[Redis] Erreur de connexion :", err.message);
  }
});
