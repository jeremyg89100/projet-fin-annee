import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  loginLimiter,
  resendCodeLimiter,
  verifyCodeLimiter,
} from "../middlewares/rate-limite.middleware.js";
import {
  forgotPasswordHandler,
  getMeHandler,
  loginHandler,
  logoutHandler,
  registerHandler,
  requestTwoFactorHandler,
  resendCodeHandler,
  resendVerificationEmailHandler,
  resetPasswordHandler,
  verifyCodeHandler,
  verifyTwoFactorHandler,
} from "./auth.controller.js";

const router = Router();

router.post("/register", registerHandler);
router.get("/verify-2fa", verifyTwoFactorHandler);
router.post("/resend-2fa", resendCodeLimiter, requestTwoFactorHandler);
router.post(
  "/resend-verification-email",
  resendCodeLimiter,
  resendVerificationEmailHandler,
);
router.post("/login", loginLimiter, loginHandler);
router.post("/verify-2fa-code", verifyCodeLimiter, verifyCodeHandler);
router.post("/resend-2fa-code", resendCodeLimiter, resendCodeHandler);
router.get("/me", authMiddleware, getMeHandler);
router.post("/logout", authMiddleware, logoutHandler);
router.post("/forgot-password", resendCodeLimiter, forgotPasswordHandler);
router.post("/reset-password", resetPasswordHandler);

export default router;
