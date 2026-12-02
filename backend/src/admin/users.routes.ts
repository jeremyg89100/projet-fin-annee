import { Router } from "express";
import { authMiddleware, requireAdmin } from "../middlewares/auth.middleware.js";
import { listUsers } from "./users.controller.js";

const router = Router();

router.get('/users', authMiddleware, requireAdmin, listUsers);

export default router;