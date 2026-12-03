import { Router } from "express";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { listProducts, listUsers } from "./admin.controller.js";

const router = Router();

router.use(requireAdmin)

router.get('users', listUsers);

router.get('products', listProducts);

export default router;