import { Router } from "express";
import { AuthController } from "./auth.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  loginLimiter,
  resendCodeLimiter,
  verifyCodeLimiter,
} from "../middlewares/rate-limite.middleware.js";

const router = Router();

router.post("/register", AuthController.registerHandler);
router.get("/verify-2fa", AuthController.verifyTwoFactorHandler);
router.post(
  "/resend-2fa",
  resendCodeLimiter,
  AuthController.requestTwoFactorHandler,
);

router.post(
  "/resend-verification-email",
  resendCodeLimiter,
  AuthController.resendVerificationEmailHandler,
);

router.post("/login", loginLimiter, AuthController.loginHandler);
router.post(
  "/verify-2fa-code",
  verifyCodeLimiter,
  AuthController.verifyCodeHandler,
);
router.post(
  "/resend-2fa-code",
  resendCodeLimiter,
  AuthController.resendCodeHandler,
);

router.get("/me", authMiddleware, AuthController.getMeHandler);
router.post("/logout", authMiddleware, AuthController.logoutHandler);

router.post(
  "/forgot-password",
  resendCodeLimiter,
  AuthController.forgotPasswordHandler,
);
router.post("/reset-password", AuthController.resetPasswordHandler);

export default router;
