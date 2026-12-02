import { NextFunction, Request, Response } from "express";
import { AuthService } from "./auth.service.js";
import {
  registerSchema,
  loginSchema,
  resetPasswordSchema,
  forgotPasswordSchema,
} from "../schemas/auth.schema.js";
import { z } from "zod";
import { AuthenticatedRequest } from "../middlewares/auth.middleware.js";

export class AuthController {
  static async registerHandler(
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

      const createdUser = await AuthService.register(parsedInput.data);

      return response.status(201).json({
        message:
          "Compte créé avec succès. Un lien de vérification a été envoyé.",
        user: createdUser,
      });
    } catch (error: any) {
      if (error.message === "Un compte existe déjà avec cette adresse email") {
        return response.status(409).json({ error: error.message });
      }

      return next(error);
    }
  }

  static async loginHandler(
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

      const result = await AuthService.login(parsedInput.data);

      if (result.requires2FA) {
        return response.status(200).json({
          message:
            "Un lien ou code de vérification vous a été envoyé par email",
          ...result,
        });
      }

      return response.status(200).json({
        message: "Connexion réussie",
        ...result,
      });
    } catch (error: any) {
      if (error.message === "INVALID_CREDENTIALS") {
        return response.status(401).json({
          error: "Email ou mot de passe incorrect",
        });
      }

      if (error.message === "EMAIL_NOT_VERIFIED") {
        return response.status(403).json({
          error:
            "Veuillez vérifier votre adresse email avant de vous connecter",
        });
      }

      return next(error);
    }
  }

  static async logoutHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        return res.status(401).json({ error: "Non autorisé " });
      }

      await AuthService.logout(userId);

      return res.status(200).json({
        message: "Déconnexion réussie ",
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getMeHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const user = await AuthService.getMe(userId);

      return res.status(200).json({
        user,
      });
    } catch (error: any) {
      if (error.message === "USER_NOT_FOUND") {
        return res.status(404).json({ error: "Utilisateur non trouvé" });
      }
      return next(error);
    }
  }

  static async verifyTwoFactorHandler(request: Request, response: Response) {
    try {
      const token = request.query.token as string;

      if (!token || typeof token !== "string") {
        return response
          .status(400)
          .json({ error: "Le token de vérification valide est requis." });
      }

      const result = await AuthService.verifyChallenge(token);

      return response.status(200).json({
        message: "Double authentification validée avec succès.",
        ...result,
      });
    } catch (error: any) {
      return response.status(400).json({ error: error.message });
    }
  }

  static async verifyCodeHandler(
    request: Request,
    response: Response,
    next: NextFunction,
  ) {
    try {
      const { userId, code } = request.body;

      if (!userId || typeof code !== "string" || code.length !== 6) {
        return response
          .status(400)
          .json({ error: "Code à 6 chiffres requis." });
      }

      const result = await AuthService.verifyCodeChallenge(userId, code);

      return response.status(200).json({
        message: "2FA réussie avec succès",
        ...result,
      });
    } catch (error: any) {
      return response.status(400).json({ error: error.message });
    }
  }

  static async requestTwoFactorHandler(request: Request, response: Response) {
    try {
      const userId = request.body.userId;

      const email = request.body.email;

      if (!userId || !email) {
        return response
          .status(400)
          .json({ error: "L'email ou le userId nest pas présent." });
      }

      const result = await AuthService.createChallenge(userId, email);

      return response.status(201).json({
        message: "Double authentification crée avec succès !",
        ...result,
      });
    } catch (error: any) {
      return response.status(500).json({ error: error.message });
    }
  }

  static async resendCodeHandler(
    request: Request,
    response: Response,
    next: NextFunction,
  ) {
    try {
      const { userId } = request.body;

      if (!userId || typeof userId !== "string") {
        return response
          .status(400)
          .json({ error: "L'identifiant utilisateur est requis." });
      }

      const user = await AuthService.getMe(userId);

      await AuthService.createCodeChallenge(userId, user.email);

      return response.status(200).json({
        message: "Un nouveau code de vérification a été envoyé par email ",
      });
    } catch (error: any) {
      if (error.message === "USER_NOT_FOUND") {
        return response.status(404).json({ error: "Utilisateur non trouvé " });
      }
      return next(error);
    }
  }

  static async forgotPasswordHandler(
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

      await AuthService.forgotPassword(parsed.data.email);

      return res.status(200).json({
        message:
          "Si un compte est associé à cet email, un lien de réinitialisation a été envoyé ",
      });
    } catch (error) {
      return next(error);
    }
  }

  static async resetPasswordHandler(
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

      await AuthService.resetPassword(
        parsed.data.token,
        parsed.data.newPassword,
      );

      return res.status(200).json({
        message: "Mot de passe réinitialisé avec succès ",
      });
    } catch (error: any) {
      if (error.message === "INVALID_OR_EXPIRED_TOKEN") {
        return res.status(400).json({ error: "Lien invalide ou expiré " });
      }

      return next(error);
    }
  }
}
