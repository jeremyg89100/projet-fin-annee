import { NextFunction, Request, Response } from "express";
import { AuthService } from "./auth.service.js";
import { registerSchema } from "../schemas/auth.schema.js";
import { z } from "zod";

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
}
