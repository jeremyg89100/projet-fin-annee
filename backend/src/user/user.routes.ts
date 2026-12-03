import { Router } from 'express';
import type { Request, Response } from 'express';
import { UserController } from './user.controller.js';
import { UserService } from './user.service.js';

const userRouter = Router();
const userService = new UserService();
const userController = new UserController(userService);

userRouter.get('/dashboard', (req: Request, res: Response) => {
  return userController.getDashboard(req, res);
});

export default userRouter;