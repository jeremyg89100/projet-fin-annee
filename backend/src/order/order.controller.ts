import type { Request, Response, NextFunction } from "express";
import { OrderService } from "./order.service.js";
import {
  createOrderSchema,
  orderParamsSchema,
} from "../schemas/order.schema.js";

const orderService = new OrderService();

export class orderController {
  static async createOrder(req: Request, res: Response, next: NextFunction) {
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

  static async getUserOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new Error("UNAUTHORIZED");
      }

      const order = await orderService.getUserOrders(userId);

      return res.status(200).json({ order });
    } catch (error) {
      next(error);
    }
  }

  static async getOrderDetails(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new Error("UNAUTHORIZED");
      }

      const { orderId } = orderParamsSchema.parse(req.params);

      if (!orderId) {
        throw new Error("ORDER_ID_REQUIRED");
      }

      const order = await orderService.getOrderDetails(userId, orderId);

      return res.status(200).json({ order });
    } catch (error) {
      next(error);
    }
  }
}
