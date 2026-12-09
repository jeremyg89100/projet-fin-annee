import { z } from "zod";

export const userIdParamSchema = z.object({
  idUser: z.uuid("idUser doit être un UUID valide"),
});

export const downloadParamsSchema = z.object({
  userId: z.uuid("userId doit être un UUID valide"),
  invoiceId: z.uuid("invoiceId doit être un UUID valide"),
});

export interface InvoicePdfItem {
  productName: string;
  quantity: number;
  unitPrice: unknown;
}

export interface InvoicePdfParams {
  invoiceNumber: string;
  issuedAt: Date;
  customerName: string;
  customerEmail: string;
  items: InvoicePdfItem[];
  subtotalAmount: number;
  discountAmount: number;
  amountHT: number;
  amountTTC: number;
  currency: string;
  status: string;
}
