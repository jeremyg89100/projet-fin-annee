import { Router } from "express";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { listProducts, listUsers, listOrders, changeRole, addProducts, listLogger} from "./admin.controller.js";

const router = Router();

router.use(requireAdmin)

router.get('/users', listUsers);

router.get('/products', listProducts);

router.post('/products', addProducts)

router.get('/orders', listOrders);

router.patch('/userRole/:userId', changeRole);

export default router;