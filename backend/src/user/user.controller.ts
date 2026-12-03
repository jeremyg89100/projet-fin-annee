import type { Request, Response, NextFunction } from "express";
import { UserService } from "./user.service.js";

export class UserController {
  static async getProfileHandler(
    request: Request,
    response: Response,
    next: NextFunction,
  ) {
    try {
      const userId = request.user?.userId;

      if (!userId) {
        response.status(401).json({ message: "Non autorisé" });
        return;
      }

      const user = await UserService.getProfile(userId);

      response.status(200).json(user);
    } catch (error) {
      next(error);
    }
  }
}
