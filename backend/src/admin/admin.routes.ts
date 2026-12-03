import { Router } from "express";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { listProducts, listUsers } from "./admin.controller.js";

const router = Router();

router.get('admin/users', requireAdmin, listUsers);

router.get('admin/products', requireAdmin, listProducts);

export default router;