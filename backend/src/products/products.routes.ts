import { Router } from "express";
import { listProducts } from "./products.controller.js";

const router = Router();

router.get('admin/products', listProducts);

export default router;