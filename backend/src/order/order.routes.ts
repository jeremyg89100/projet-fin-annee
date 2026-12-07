import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { OrderController } from "./order.controller.js";

const orderRouter = Router();

orderRouter.post("/", authMiddleware, OrderController.createOrder);
orderRouter.get("/", authMiddleware, OrderController.getUserOrders);
orderRouter.get("/:orderId", authMiddleware, OrderController.getOrderDetails);
orderRouter.post("/:orderId/cancel", OrderController.cancelOrder);
orderRouter.post("/:orderId/refund", OrderController.refundOrder);

export default orderRouter;
