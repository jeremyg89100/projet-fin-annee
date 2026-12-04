import { Response, Request } from "express";
import * as productsService from "./products.service.js";


const limit = 10;


export async function listProducts(req: Request, res: Response) {
    try {
        const page = Math.max(parseInt(req.query.page as string) || 1, 1);
        const result = await productsService.getProducts(page, limit);
        res.json(result);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Erreur interne"});
    }
}

export async function getProductById(
    req: Request<{ productId: string }>,
    res: Response
) {
    try {
        const { productId } = req.params;

        const product = await productsService.getProductById(productId);

        if (!product) {
            return res.status(404).json({ error: "Produit introuvable" });
        }

        res.json(product);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur serveur" });
    }
}
export async function updateProduct(
    req: Request<{ productId: string }>,
    res: Response
) {
    try {
        const { productId } = req.params;
        const { name, currentPrice, description, stockQuantity } = req.body;

        if (
            typeof name !== "string" ||
            name.trim() === "" ||
            !Number.isFinite(Number(currentPrice)) ||
            Number(currentPrice) < 0 ||
            !Number.isInteger(Number(stockQuantity)) ||
            Number(stockQuantity) < 0 ||
            (description !== null && typeof description !== "string")
        ) {
            return res.status(400).json({ error: "Données invalides" });
        }

        const product = await productsService.updateProduct(productId, {
            name: name.trim(),
            currentPrice: Number(currentPrice),
            description: description ?? null,
            stockQuantity: Number(stockQuantity),
        });

        return res.status(200).json(product);
    } catch (error: any) {
        if (error.code === "P2025") {
            return res.status(404).json({ error: "Produit introuvable" });
        }

        console.error(error);
        return res.status(500).json({ error: "Erreur serveur" });
    }
}