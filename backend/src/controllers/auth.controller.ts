import type { Request, Response } from 'express';
import { AuthService } from '../services/auth.service.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  async register(req: Request, res: Response): Promise<void> {
    const { email, password, firstName, lastName } = req.body;

    const registeredUser = await this.authService.registerUser({
      email,
      password,
      firstName,
      lastName,
    });

    res.status(201).json({
      message: 'Compte créé. Vérifiez votre boîte e-mail.',
      user: registeredUser,
    });
  }
}