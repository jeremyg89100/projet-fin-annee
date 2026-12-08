import { rateLimit } from "express-rate-limit";

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: {
    error:
      "Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.",
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

export const resendCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  message: {
    error: "Trop de demandes de renvoi de code, veuillez patienter 15 minutes",
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
