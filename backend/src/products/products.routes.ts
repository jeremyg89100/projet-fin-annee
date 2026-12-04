import { Router } from "express";
import likeRouter from "../like/like.routes.js";
import * as productController from "./products.controller.js";

const router = Router();

router.get("/", productController.listProducts);
router.get("/:productId", productController.getProductById);
router.use("/", likeRouter);

export default router;