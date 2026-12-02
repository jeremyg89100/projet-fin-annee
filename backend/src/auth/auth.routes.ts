import { Router } from "express";
import { AuthController } from "./auth.controller.js";
import {
  authMiddleware,
  loginLimiter,
} from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/verify-2fa", AuthController.verifyTwoFactorHandler);
router.post("/resend-2fa", AuthController.requestTwoFactorHandler);
router.post("/register", AuthController.registerHandler);
router.post("/login", loginLimiter, AuthController.loginHandler);
router.get("/me", authMiddleware, AuthController.getMeHandler);
router.post("/logout", authMiddleware, AuthController.logoutHandler);

export default router;
