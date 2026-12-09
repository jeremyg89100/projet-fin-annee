import type { DiscountType } from "../generated/prisma/client.js";

export interface DevLogEntry {
  date: string;
  statusCode: number;
  method: string;
  path: string;
  message: string;
  stack?: string;
}

export interface CreatePromoCodeInput {
  code: string;
  type: DiscountType;
  amount: number;
  startsAt: Date;
  expiresAt: Date;
}
