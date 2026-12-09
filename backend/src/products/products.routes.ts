import { Router } from "express";
import likeRouter from "../like/like.routes.js";
import * as productController from "./products.controller.js";
import {
  authMiddleware,
  optionalAuthMiddleware,
} from "../middlewares/auth.middleware.js";
import { requireEditor } from "../middlewares/requireEditor.js";
import { uploadProductImage } from "../lib/upload.js";

const router = Router();

router.use("/", likeRouter);
router.get("/", productController.listProducts);
router.get("/produits", productController.getHomeProducts);
router.get(
  "/:productId",
  optionalAuthMiddleware,
  productController.getProductById,
);
router.put(
  "/:productId",
  authMiddleware,
  requireEditor,
  productController.updateProduct,
);

router.post(
  "/image",
  authMiddleware,
  requireEditor,
  uploadProductImage,
  productController.uploadImage,
);

router.post(
  "/",
  authMiddleware,
  requireEditor,
  productController.createProduct,
);

router.delete(
  "/:productId",
  authMiddleware,
  requireEditor,
  productController.deleteProduct,
);

export default router;
