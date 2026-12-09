import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import {
  cancelOrderController,
  createOrderController,
  getOrderDetailsController,
  getUserOrdersController,
  refundOrderController,
} from "./order.controller.js";

const orderRouter = Router();

orderRouter.use(authMiddleware);

orderRouter.post("/", createOrderController);
orderRouter.get("/", getUserOrdersController);
orderRouter.get("/:orderId", getOrderDetailsController);
orderRouter.post("/:orderId/cancel", cancelOrderController);
orderRouter.post("/:orderId/refund", requireAdmin, refundOrderController);

export default orderRouter;
