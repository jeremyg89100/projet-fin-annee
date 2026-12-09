import { Router } from "express";
import likeRouter from "../like/like.routes.js";
import * as productController from "./products.controller.js";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireEditor } from "../middlewares/requireEditor.js";

const router = Router();

router.use("/", likeRouter);
router.get("/", productController.listProducts);
router.get("/:productId", authMiddleware, productController.getProductById);
router.post(
  "/:productId/purchase",
  authMiddleware,
  productController.purchaseProduct,
);

router.put(
  "/:productId",
  authMiddleware,
  requireEditor,
  productController.updateProduct,
);

router.post(
  "/",
  authMiddleware,
  requireEditor,
  productController.createProduct
);

export default router;
