import { Request, Response } from "express";
import { AuthService } from "./auth.service.js";

export class AuthController {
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
