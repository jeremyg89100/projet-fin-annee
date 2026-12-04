
import { Router } from "express";
import { CartController } from "./cart.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const cartRouter = Router();
const cartController = new CartController();

// Récupérer le panier de l'utilisateur connecté
cartRouter.get("/items", authMiddleware, cartController.getMyCart);

// Ajouter un article
cartRouter.post("/items", authMiddleware, cartController.addItem);

// Vérifier un article sans l'ajouter
cartRouter.post("/items/validate", authMiddleware, cartController.validateItem);

// Modifier la quantité d'un article
cartRouter.patch("/items/:productId", authMiddleware, cartController.updateItem);

// Supprimer un article
cartRouter.delete("/items/:productId", authMiddleware, cartController.removeItem);

// Calculer les totaux et appliquer un code promo
cartRouter.post("/calculate", authMiddleware, cartController.calculateCart);

export { cartRouter };
