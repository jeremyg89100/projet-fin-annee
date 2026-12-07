import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { OrderController } from "./order.controller.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";

const orderRouter = Router();

orderRouter.use(authMiddleware);

orderRouter.post("/", OrderController.createOrder);
orderRouter.get("/", OrderController.getUserOrders);
orderRouter.get("/:orderId", OrderController.getOrderDetails);
orderRouter.post("/:orderId/cancel", OrderController.cancelOrder);
orderRouter.post("/:orderId/refund", requireAdmin, OrderController.refundOrder);

export default orderRouter;
