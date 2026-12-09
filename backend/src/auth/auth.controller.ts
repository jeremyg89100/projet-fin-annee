import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationEmailSchema,
  resetPasswordSchema,
  userIdBodySchema,
  verifyCodeSchema,
  verifyTokenQuerySchema,
} from "../schemas/auth.schema.js";
import * as authService from "./auth.service.js";

export async function registerHandler(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const parsedInput = registerSchema.safeParse(request.body);

    if (!parsedInput.success) {
      return response.status(400).json({
        error: "Données d’inscription invalides",
        details: z.treeifyError(parsedInput.error),
      });
    }

    const createdUser = await authService.register(parsedInput.data);

    return response.status(201).json({
      message: "Compte créé avec succès. Un lien de vérification a été envoyé.",
      user: createdUser,
    });
  } catch (error) {
    return next(error);
  }
}

export async function loginHandler(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const parsedInput = loginSchema.safeParse(request.body);

    if (!parsedInput.success) {
      return response.status(400).json({
        error: "Données de connexion invalides",
        details: z.treeifyError(parsedInput.error),
      });
    }

    const result = await authService.login(parsedInput.data);

    if (result.requires2FA) {
      return response.status(200).json({
        message: "Un lien ou code de vérification vous a été envoyé par email",
        ...result,
      });
    }

    return response.status(200).json({
      message: "Connexion réussie",
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function logoutHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user?.userId;
    const token = req.headers.authorization?.split(" ")[1];

    if (!userId) {
      return res.status(401).json({ error: "Authentification requise." });
    }

    await authService.logout(userId, token);

    return res.status(200).json({
      message: "Déconnexion réussie",
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: "Authentification requise." });
    }

    const user = await authService.getMe(userId);

    return res.status(200).json({
      user,
    });
  } catch (error) {
    return next(error);
  }
}

export async function verifyTwoFactorHandler(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const parsed = verifyTokenQuerySchema.safeParse(request.query);

    if (!parsed.success) {
      return response.status(400).json({
        error: "Le token de vérification valide est requis",
        details: z.treeifyError(parsed.error),
      });
    }

    const result = await authService.verifyChallenge(parsed.data.token);

    return response.status(200).json({
      message: "Vérification effectuée avec succès",
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function verifyCodeHandler(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const parsed = verifyCodeSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({
        error: "Code à 6 chiffres requis",
        details: z.treeifyError(parsed.error),
      });
    }

    const result = await authService.verifyCodeChallenge(
      parsed.data.userId,
      parsed.data.code,
    );

    return response.status(200).json({
      message: "Authentification 2FA réussie",
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function requestTwoFactorHandler(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const parsed = userIdBodySchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({
        error: "L'identifiant utilisateur est requis",
        details: z.treeifyError(parsed.error),
      });
    }

    const result = await authService.createChallenge(parsed.data.userId);

    return response.status(200).json({
      message: "Un nouveau lien de vérification a été envoyé par email",
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function resendCodeHandler(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const parsed = userIdBodySchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({
        error: "L'identifiant utilisateur est requis",
        details: z.treeifyError(parsed.error),
      });
    }

    await authService.createCodeChallenge(parsed.data.userId);

    return response.status(200).json({
      message: "Un nouveau code de vérification a été envoyé par email",
    });
  } catch (error) {
    return next(error);
  }
}

export async function forgotPasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Email invalide",
        details: z.treeifyError(parsed.error),
      });
    }

    await authService.forgotPassword(parsed.data.email);

    return res.status(200).json({
      message:
        "Si un compte est associé à cet email, un lien de réinitialisation a été envoyé",
    });
  } catch (error) {
    return next(error);
  }
}

export async function resetPasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Données invalides",
        details: z.treeifyError(parsed.error),
      });
    }

    await authService.resetPassword(parsed.data.token, parsed.data.newPassword);

    return res.status(200).json({
      message: "Mot de passe réinitialisé avec succès",
    });
  } catch (error) {
    return next(error);
  }
}

export async function resendVerificationEmailHandler(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const parsed = resendVerificationEmailSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({
        error: "Une adresse email valide est requise",
        details: z.treeifyError(parsed.error),
      });
    }

    await authService.resendVerificationEmail(parsed.data.email);

    return response.status(200).json({
      message:
        "Si un compte non vérifié existe avec cette adresse, un email de vérification a été envoyé.",
    });
  } catch (error) {
    return next(error);
  }
}
