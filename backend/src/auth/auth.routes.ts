import { Router } from "express";
import { AuthController } from "./auth.controller.js";

const router = Router();

router.get("/verify-2fa", AuthController.verifyTwoFactorHandler);
router.post("/resend-2fa", AuthController.requestTwoFactorHandler);

export default router;
