import { Router } from "express";
import * as productController from "./products.controller.js";

const router = Router();

router.get('/', productController.listProducts);
router.get('/:productId', productController.getProductById)

export default router;