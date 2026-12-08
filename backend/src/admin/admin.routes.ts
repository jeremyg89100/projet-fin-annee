import { Router } from "express";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  listProducts,
  listUsers,
  listOrders,
  changeRole,
  toggleBan,
  listLogger,
} from "./admin.controller.js";

const router = Router();

router.use(authMiddleware, requireAdmin);

router.get("/users", listUsers);

router.get("/products", listProducts);

router.get("/orders", listOrders);

router.patch("/userRole/:userId", changeRole);

router.patch("/userBan/:userId", toggleBan);

router.get("/logger-dev", listLogger);

export default router;