import type { Request, Response, NextFunction } from "express";
import { AppError } from "../lib/errors.js";
import { OrderService } from "./order.service.js";
import {
  createOrderSchema,
  orderParamsSchema,
  refundOrderSchema,
} from "../schemas/order.schema.js";
import { createCheckoutSessionForOrder } from "../stripe/stripe.service.js";

const orderService = new OrderService();

export class OrderController {
  static async createOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new AppError(401, "Authentification requise.", "UNAUTHORIZED");
      }

      const parsedData = createOrderSchema.parse(req.body);

      const order = await orderService.createOrder(userId, parsedData);

      try {
        const session = await createCheckoutSessionForOrder({
          orderId: order.id,
          requesterUserId: userId,
          requesterRole: req.user?.role,
          requestOrigin: req.headers.origin,
        });
        return res.status(201).json({ order, checkoutUrl: session.url });
      } catch (stripeError) {
        await orderService.markOrderAsCancelled(order.id, userId);
        throw stripeError;
      }
    } catch (error) {
      next(error);
    }
  }

  static async getUserOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new AppError(401, "Authentification requise.", "UNAUTHORIZED");
      }

      const page = req.query.page
        ? Number.parseInt(req.query.page as string, 10)
        : 1;

      const order = await orderService.getUserOrders(userId, page);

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
        throw new AppError(401, "Authentification requise.", "UNAUTHORIZED");
      }

      const { orderId } = orderParamsSchema.parse(req.params);

      const order = await orderService.getOrderDetails(
        userId,
        orderId,
        req.user?.role,
      );

      return res.status(200).json({ order });
    } catch (error) {
      next(error);
    }
  }

  static async cancelOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new AppError(401, "Authentification requise.", "UNAUTHORIZED");
      }

      const { orderId } = orderParamsSchema.parse(req.params);

      const order = await orderService.markOrderAsCancelled(orderId, userId);

      return res.status(200).json({ order });
    } catch (error) {
      next(error);
    }
  }

  static async refundOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const { orderId } = orderParamsSchema.parse(req.params);
      const { restoreStock } = refundOrderSchema.parse(req.body ?? {});

      const order = await orderService.refundOrder(orderId, restoreStock);

      return res.status(200).json({ order });
    } catch (error) {
      next(error);
    }
  }
}
