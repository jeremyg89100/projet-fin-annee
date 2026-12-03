import { Router } from "express";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { listProducts, listUsers, listOrders } from "./admin.controller.js";

const router = Router();

router.use(requireAdmin)

router.get('users', listUsers);

router.get('products', listProducts);

router.get('orders', listOrders);

export default router;