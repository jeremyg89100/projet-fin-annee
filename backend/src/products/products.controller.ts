import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  productIdSchema,
  updateProductSchema,
} from "../schemas/product.schema.js";
import * as productsService from "./products.service.js";

const PAGE_LIMIT = 10;
const HOME_PRODUCTS_LIMIT = 6;

const productIdSchema = z.uuid("productId doit être un UUID valide");

const purchaseBodySchema = z.object({
  quantity: z
    .number()
    .int()
    .min(1, "Quantité minimale : 1")
    .optional()
    .default(1),
});

const createProductSchema = z.object({
  name: z.string().min(1).max(100),
  currentPrice: z.number().min(0),
  stockQuantity: z.number().int().min(0),
  description: z.string().nullable().default(null),
  type: z.enum(["ALIMENTAIRE", "EQUIPEMENT", "AUTRE"]).default("AUTRE"),
});

export async function listProducts(req: Request, res: Response) {
  try {
    const page = Math.max(parseInt(req.query.page as string, 10) || 1, 1);
    const result = await productsService.getProducts(page, PAGE_LIMIT);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function getProductById(
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsedId = productIdSchema.safeParse(req.params.productId);
    if (!parsedId.success) {
      return res.status(400).json({ error: "Identifiant produit invalide." });
    }

    const product = await productsService.getProductById(
      parsedId.data,
      req.user?.role,
    );

    return res.status(200).json(product);
  } catch (error) {
    return next(error);
  }
}

export async function updateProduct(
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsedId = productIdSchema.safeParse(req.params.productId);
    if (!parsedId.success) {
      return res.status(400).json({ error: "Identifiant produit invalide." });
    }

    const parsedBody = updateProductSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({
        error: "Données invalides",
        details: z.treeifyError(parsedBody.error),
      });
    }

    const product = await productsService.updateProduct(
      parsedId.data,
      parsedBody.data,
    );

    return res.status(200).json(product);
  } catch (error) {
    return next(error);
  }
}

export async function getHomeProducts(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const products =
      await productsService.getLatestProducts(HOME_PRODUCTS_LIMIT);
    return res.status(200).json({ products });
  } catch (error) {
    return next(error);
  }
}
export async function createProduct(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const parsedData = createProductSchema.parse(req.body);

    const product = await productsService.createProduct(parsedData);

    return res.status(201).json(product);
  } catch (error) {
    next(error);
  }
}