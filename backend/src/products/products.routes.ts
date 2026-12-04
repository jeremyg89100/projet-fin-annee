import { Router } from "express";
import * as productController from "./products.controller.js";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireEditor } from "../middlewares/requireEditor.js";

const router = Router();

router.get('/', productController.listProducts);
router.get('/:productId', productController.getProductById);

router.put(
  '/:productId',
  authMiddleware,
  requireEditor,
  productController.updateProduct
);

export default router;