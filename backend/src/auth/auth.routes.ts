import { Router } from "express";
import { AuthController } from "./auth.controller.js";

const router = Router();

router.get("/verify-2fa", AuthController.verifyTwoFactorHandler);
router.post("/resend-2fa", AuthController.requestTwoFactorHandler);
router.post("/register", AuthController.registerHandler);
router.post("/login", AuthController.loginHandler);
router.post("/me", AuthController.getMeHandler);
router.post("/logout", AuthController.logoutHandler);

export default router;
