import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  productIdSchema,
  updateProductSchema,
  createProductSchema,
} from "../schemas/product.schema.js";
import * as productsService from "./products.service.js";

const PAGE_LIMIT = 10;
const HOME_PRODUCTS_LIMIT = 6;

export async function listProducts(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const page = Math.max(parseInt(req.query.page as string, 10) || 1, 1);
    const rawSort = Array.isArray(req.query.sort)
      ? req.query.sort.join(",")
      : typeof req.query.sort === "string"
        ? req.query.sort
        : undefined;

    const result = await productsService.getProducts(page, PAGE_LIMIT, rawSort);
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
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsedData = createProductSchema.parse(req.body);

    const product = await productsService.createProduct(parsedData);

    return res.status(201).json(product);
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsedId = productIdSchema.safeParse(req.params.productId);
    if (!parsedId.success) {
      return res.status(400).json({ error: "Identifiant produit invalide." });
    }

    await productsService.deleteProduct(parsedId.data);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

export function uploadImage(req: Request, res: Response) {
  if (!req.file) {
    return res.status(400).json({ error: "Aucune image reçue." });
  }
  return res
    .status(201)
    .json({ imageUrl: `/assets/products/${req.file.filename}` });
}
