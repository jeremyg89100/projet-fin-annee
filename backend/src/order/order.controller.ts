import type { Request, Response, NextFunction } from "express";
import { OrderService } from "./order.service.js";
import { createOrderSchema } from "../schemas/order.schema.js";

const orderService = new OrderService();

export async function createOrder(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      throw new Error("UNAUTHORIZED");
    }

    const parsedData = createOrderSchema.parse(req.body);

    const order = await orderService.createOrder(userId, parsedData);

    return res.status(201).json({ order });
  } catch (error) {
    next(error);
  }
}
