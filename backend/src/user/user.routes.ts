import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  deleteAccountController,
  getProfileController,
  toggle2faController,
  updatePasswordController,
  updateProfileController,
} from "./user.controller.js";

const userRouter = Router();

userRouter.get("/me", authMiddleware, getProfileController);
userRouter.patch("/me", authMiddleware, updateProfileController);
userRouter.patch("/me/password", authMiddleware, updatePasswordController);
userRouter.patch("/me/2fa", authMiddleware, toggle2faController);
userRouter.delete("/me", authMiddleware, deleteAccountController);

export default userRouter;
