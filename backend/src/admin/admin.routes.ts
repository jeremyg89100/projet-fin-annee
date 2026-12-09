import { Router } from "express";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import * as adminController from "./admin.controller.js";

const router = Router();

router.use(authMiddleware, requireAdmin);

router.get("/users", adminController.listUsers);

router.get("/products", adminController.listProducts);

router.post("/products", adminController.addProducts);

router.get("/orders", adminController.listOrders);

router.patch("/userRole/:userId", adminController.changeRole);

router.get("/logger-dev", adminController.listLogger);

router.post("/promo-code", adminController.ajoutCodePromo);

router.get('/promo-code', adminController.listPromoCode);

router.delete('/promo-code/:id', adminController.deleteCodePromo);

router.post("/userBan/:userId", adminController.toggleBan);

export default router;
