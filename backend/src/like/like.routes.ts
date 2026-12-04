import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { toggleProductLikeController } from "./like.controller.js";

const likeRouter = Router();

likeRouter.post(
  "/:productId/like",
  authMiddleware,
  toggleProductLikeController,
);

export default likeRouter;