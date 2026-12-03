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