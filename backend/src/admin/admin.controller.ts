import { Response, Request } from "express";
import { UserRole } from "../generated/prisma/enums.js";
import * as adminService from "./admin.service.js"

const limit = 10;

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

export async function updateRole(req: Request<{ userId: string}>, res: Response) {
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