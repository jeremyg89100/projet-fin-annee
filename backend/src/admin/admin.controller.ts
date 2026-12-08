import { Response, Request, NextFunction } from "express";
import { UserRole } from "../generated/prisma/enums.js";
import * as adminService from "./admin.service.js"

const limit = 10;

// Test
export async function listUsers(req: Request, res: Response) {
    try {
        const page = Math.max(parseInt(req.query.page as string) || 1, 1);
        const result = await adminService.getUsers(page, limit);
        res.json(result);
    } catch  (err) {
        console.error(err);
        res.status(500).json({ error: "Erreur interne"});
    }
}

export async function listProducts(req: Request, res: Response) {
    try {
        const page = Math.max(parseInt(req.query.page as string) || 1, 1);
        const result = await adminService.getProducts(page, limit);
        res.json(result);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Erreur interne"});
    }
}

export async function listOrders(req: Request, res: Response) {
    try {
        const page = Math.max(parseInt(req.query.page as string) || 1, 1);
        const result = await adminService.getOrders(page, limit);
        res.json(result);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Erreur interne"});
    }
}

export async function changeRole(req: Request<{ userId: string}>, res: Response) {
    try {
        const {userId} = req.params;
        const {role} = req.body;

        if (!Object.values(UserRole).includes(role)) {
            return res.status(400).json({
                error: `Rôle invalide. Valeurs possibles : ${Object.values(UserRole).join(", ")}`,
            })
        }

        const user = await adminService.updateRole(userId, role);

        if (!user) {
            return res.status(400).json({ error: "Utilisateur introuvable"});
        }

        res.json(user);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Erreur interne"});
    }
}

export async function addProducts(req: Request, res: Response) {
    try {
        const { name, currentPrice, description, imageUrl, stockQuantity } = req.body;

        if (typeof name !== "string" || name.trim() === "") {
            return res.status(404).json({ error: "Le nom est obligatoire"});
        }

        const isValidPrice = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;

        if (!isValidPrice(currentPrice)) {
            return res.status(400).json({
                error: "basePrice et currentPrice doivent être des nombres positifs",
            });
        }

        if (stockQuantity !== undefined && (!Number.isInteger(stockQuantity) || stockQuantity < 0)) {
            return res.status(400).json({error: "stockQuantity doit être un entier positif ou nul",});
        }

        const product = await adminService.postProduct({
            name: name.trim(),
            description,
            imageUrl,
            stockQuantity,
            currentPrice,
            previousPrice: currentPrice,
            basePrice: currentPrice,
            slug: ""
        });
        res.status(201).json(product);
        
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Erreur interne"});
    }
}

export async function listLogger(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const logs = await adminService.getDevLogs();
    return res.status(200).json({ logs });
  } catch (error) {
    return next(error);
  }
}

export async function toggleBan(req: Request<{ userId: string }>, res: Response) {
  try {
    const { userId } = req.params;
    const updatedUser = await adminService.toggleUserBan(userId);

    if (!updatedUser) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }

    return res.json(updatedUser);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erreur interne" });

  }

}