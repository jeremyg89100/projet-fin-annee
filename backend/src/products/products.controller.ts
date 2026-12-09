import { NextFunction, Request, Response } from "express";
import * as productsService from "./products.service.js";
import { z } from "zod";
import { getUserRole } from "../admin/admin.service.js";
import { AuthenticatedRequest } from "../middlewares/auth.middleware.js";

const limit = 10;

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
    const result = await productsService.getProducts(page, limit);
    return res.status(200).json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erreur interne" });
  }
}

export async function getProductById(
  req: AuthenticatedRequest & Request<{ productId: string }>,
  res: Response,
) {
  try {
    const userId = req.user?.userId;
    const role = userId ? await getUserRole(userId) : null;

    const { productId } = req.params;
    const product = await productsService.getProductById(productId, role ?? undefined);

    if (!product) {
      return res.status(404).json({ error: "Produit introuvable" });
    }

    return res.status(200).json(product);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erreur serveur" });
  }
}

export async function updateProduct(
  req: Request<{ productId: string }>,
  res: Response,
) {
  try {
    const { productId } = req.params;
    const { name, currentPrice, description, stockQuantity } = req.body;

    const prix =
      typeof currentPrice === "number" ||
      (typeof currentPrice === "string" && currentPrice.trim() !== "")
        ? Number(currentPrice)
        : NaN;

    const stock =
      typeof stockQuantity === "number" ||
      (typeof stockQuantity === "string" && stockQuantity.trim() !== "")
        ? Number(stockQuantity)
        : NaN;

    if (
      typeof name !== "string" ||
      name.trim() === "" ||
      !Number.isFinite(prix) ||
      prix < 0 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      (description !== undefined &&
        description !== null &&
        typeof description !== "string")
    ) {
      return res.status(400).json({ error: "Données invalides" });
    }

    const product = await productsService.updateProduct(productId, {
      name: name.trim(),
      currentPrice: prix,
      description: description ?? null,
      stockQuantity: stock,
    });

    return res.status(200).json(product);
  } catch (error: any) {
    if (error?.code === "P2025") {
      return res.status(404).json({ error: "Produit introuvable" });
    }

    console.error(error);
    return res.status(500).json({ error: "Erreur serveur" });
  }
}

export async function purchaseProduct(
  req: AuthenticatedRequest & Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsedId = productIdSchema.safeParse(req.params.productId);
    if (!parsedId.success) {
      return res.status(400).json({ error: "Identifiant produit invalide." });
    }

    const parsedBody = purchaseBodySchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      return res.status(400).json({
        error: "Quantité invalide",
        details: z.treeifyError(parsedBody.error),
      });
    }

    const userId = req.user?.userId;
    const role = userId ? await getUserRole(userId) : null;

    const updated = await productsService.purchaseProduct(
      parsedId.data,
      parsedBody.data.quantity,
      role ?? undefined
    );
    return res.status(200).json({
      message: "Achat enregistré et prix mis à jour.",
      product: updated,
    });
  } catch (error) {
    if (error instanceof productsService.ProductServiceError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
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