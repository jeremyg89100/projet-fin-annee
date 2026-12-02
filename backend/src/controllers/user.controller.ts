import type { Request as ExpressRequest, Response } from 'express';
import { UserService } from '../services/user.service.js';

export interface AuthenticatedRequest extends ExpressRequest {
  userId?: string;
}

export class UserController {
  constructor(private readonly userService: UserService) {}

  async getDashboard(req: AuthenticatedRequest, res: Response): Promise<void> {
    const authenticatedUserId = req.userId;

    if (!authenticatedUserId) {
      res.status(401).json({ message: 'Utilisateur non authentifié' });
      return;
    }

    const userProfile = await this.userService.findUserProfileById(authenticatedUserId);

    if (!userProfile) {
      res.status(404).json({ message: 'Utilisateur introuvable' });
      return;
    }

    res.status(200).json({
      nom: userProfile.lastName,
      prenom: userProfile.firstName,
      mail: userProfile.email,
    });
  }
}