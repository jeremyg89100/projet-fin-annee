import { Router } from "express";
import { CartController } from "./cart.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const cartRouter = Router();
const cartController = new CartController();

cartRouter.post("/items", authMiddleware, cartController.validateItem);

export { cartRouter };