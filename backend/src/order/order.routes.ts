import { Router } from "express";
import { createOrder } from "./order.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const orderRouter = Router();

orderRouter.post("/", authMiddleware, createOrder);

export default orderRouter;
