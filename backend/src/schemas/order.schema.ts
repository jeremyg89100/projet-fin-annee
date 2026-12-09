import { z } from "zod";

export const orderItemInputSchema = z.object({
  productId: z.uuid("L'identifiant du produit doit être un UUID valide"),
  quantity: z
    .number()
    .int("La quantité doit être un nombre entier")
    .positive("La quantité doit être supérieure à 0"),
});

export const createOrderSchema = z.object({
  items: z
    .array(orderItemInputSchema)
    .min(1, "La commande doit contenir au moins un article")
    .refine(
      (items) => {
        const ids = items.map((item) => item.productId);
        return new Set(ids).size === ids.length;
      },
      {
        message:
          "Chaque produit ne doit apparaître qu'une seule fois dans la commande",
      },
    ),
  discountCode: z
    .string()
    .trim()
    .toUpperCase()
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
});

export const orderParamsSchema = z.object({
  orderId: z.uuid("L'identifiant de commande doit être un UUID valide"),
});

export const promoCodeParamsSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Code promo requis")
    .max(50, "Code promo trop long"),
});

export const refundOrderSchema = z.object({
  restoreStock: z.boolean().default(true),
});

export type RefundOrderInput = z.infer<typeof refundOrderSchema>;
export type OrderItemInput = z.infer<typeof orderItemInputSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export interface RestoreStockItem {
  productId: string | null;
  quantity: number;
}

export interface DynamicPricingOrder {
  items: {
    productId: string | null;
    productName: string;
    quantity: number;
  }[];
  user: {
    firstName: string;
    lastName: string;
  };
}
