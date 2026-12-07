import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { orderController } from "./order.controller.js";

const orderRouter = Router();

orderRouter.post("/", authMiddleware, orderController.createOrder);
orderRouter.get("/", authMiddleware, orderController.getUserOrders);
orderRouter.get("/:orderId", authMiddleware, orderController.getOrderDetails);

export default orderRouter;
