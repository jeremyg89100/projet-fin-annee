import type { Request, Response, NextFunction } from "express";
import { UserService } from "./user.service.js";
import {
  updatePasswordSchema,
  updateProfileSchema,
} from "../schemas/user.schema.js";
import z from "zod";

export class UserController {
  static async getProfileHandler(
    request: Request,
    response: Response,
    next: NextFunction,
  ) {
    try {
      const userId = request.user?.userId;

      if (!userId) {
        return response.status(401).json({ message: "Non autorisé" });
      }

      const user = await UserService.getProfile(userId);

      response.status(200).json(user);
    } catch (error) {
      next(error);
    }
  }

  static async updateProfileHandler(
    request: Request,
    response: Response,
    next: NextFunction,
  ) {
    try {
      const userId = request.user?.userId;

      if (!userId) {
        return response.status(401).json({ message: "Non autorisé" });
      }

      const parsedInput = updateProfileSchema.safeParse(request.body);

      if (!parsedInput.success) {
        return response.status(400).json({
          error: "Données de modifications de profil invalides",
          details: z.treeifyError(parsedInput.error),
        });
      }

      const userUpdate = await UserService.updateProfile(
        userId,
        parsedInput.data,
      );

      return response.status(200).json(userUpdate);
    } catch (error) {
      next(error);
    }
  }

  static async updatePasswordHandler(
    request: Request,
    response: Response,
    next: NextFunction,
  ) {
    try {
      const userId = request.user?.userId;

      if (!userId) {
        return response.status(401).json({ message: "Non autorisé" });
      }

      const parsedInput = updatePasswordSchema.safeParse(request.body);

      if (!parsedInput.success) {
        return response.status(400).json({
          error: "Données de modifications de mot de passe invalides",
          details: z.treeifyError(parsedInput.error),
        });
      }

      const userUpdate = await UserService.updatePassword(
        userId,
        parsedInput.data,
      );

      return response.status(200).json(userUpdate);
    } catch (error) {
      next(error);
    }
  }
}
