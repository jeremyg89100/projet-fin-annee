import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { UserController } from "./user.controller.js";

const userRouter = Router();

userRouter.get("/me", authMiddleware, UserController.getProfileHandler);
userRouter.patch("/me", authMiddleware, UserController.updateProfileHandler);
userRouter.patch(
  "/me/password",
  authMiddleware,
  UserController.updatePasswordHandler,
);
userRouter.patch("/me/2fa", authMiddleware, UserController.toggle2faHandler);
userRouter.delete("/me", authMiddleware, UserController.removeHandler);

export default userRouter;
