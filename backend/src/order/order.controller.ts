import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors.js";
import {
  createOrderSchema,
  orderParamsSchema,
  promoCodeParamsSchema,
  refundOrderSchema,
} from "../schemas/order.schema.js";
import {
  createCheckoutSessionForOrder,
  refundOrderPayment,
} from "../stripe/stripe.service.js";
import {
  createOrder,
  getOrderDetails,
  getUserOrders,
  markOrderAsCancelled,
  validatePromoCode,
} from "./order.service.js";

export async function createOrderController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      throw new AppError(401, "Authentification requise.", "UNAUTHORIZED");
    }

    const parsedData = createOrderSchema.parse(req.body);
    const order = await createOrder(userId, parsedData);

    try {
      const session = await createCheckoutSessionForOrder({
        orderId: order.id,
        requesterUserId: userId,
        requesterRole: req.user?.role,
        requestOrigin: req.headers.origin,
      });
      return res.status(201).json({ order, checkoutUrl: session.url });
    } catch (stripeError) {
      await markOrderAsCancelled(order.id, userId);
      throw stripeError;
    }
  } catch (error) {
    return next(error);
  }
}

export async function getUserOrdersController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      throw new AppError(401, "Authentification requise.", "UNAUTHORIZED");
    }

    const page = req.query.page
      ? Number.parseInt(req.query.page as string, 10)
      : 1;

    const order = await getUserOrders(userId, page);
    return res.status(200).json({ order });
  } catch (error) {
    return next(error);
  }
}

export async function getOrderDetailsController(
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
    const order = await getOrderDetails(userId, orderId, req.user?.role);

    return res.status(200).json({ order });
  } catch (error) {
    return next(error);
  }
}

export async function cancelOrderController(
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
    const order = await markOrderAsCancelled(orderId, userId);

    return res.status(200).json({ order });
  } catch (error) {
    return next(error);
  }
}

export async function refundOrderController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { orderId } = orderParamsSchema.parse(req.params);
    const { restoreStock } = refundOrderSchema.parse(req.body ?? {});

    const order = await refundOrderPayment(orderId, restoreStock);
    return res.status(200).json({ order });
  } catch (error) {
    return next(error);
  }
}

export async function validatePromoCodeController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { code } = promoCodeParamsSchema.parse(req.params);
    const discount = await validatePromoCode(code);
    return res.status(200).json({ discount });
  } catch (error) {
    return next(error);
  }
}
