import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

const skipInTest = () => env.NODE_ENV === "test";

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  skip: (req) => {
    if (skipInTest()) return true;
    return req.path.startsWith("/toxicity");
  },
  message: {
    error: "Trop de requêtes. Veuillez patienter quelques minutes.",
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

export const publicFormLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skip: skipInTest,
  message: {
    error: "Trop de demandes envoyées. Veuillez réessayer dans 15 minutes.",
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skip: skipInTest,
  message: {
    error:
      "Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.",
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

export const verifyCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skip: skipInTest,
  message: {
    error:
      "Trop de tentatives de vérification. Veuillez réessayer dans 15 minutes.",
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

export const resendCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  skip: skipInTest,
  message: {
    error: "Trop de demandes de renvoi de code, veuillez patienter 15 minutes",
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
