import { Response, Request, NextFunction } from "express";
import { UserRole } from "../generated/prisma/enums.js";
import * as adminService from "./admin.service.js";

const limit = 10;

export async function listUsers(req: Request, res: Response) {
  try {
    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const result = await adminService.getUsers(page, limit);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur interne" });
  }
}

export async function listProducts(req: Request, res: Response) {
  try {
    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const result = await adminService.getProducts(page, limit);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur interne" });
  }
}

export async function listOrders(req: Request, res: Response) {
  try {
    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const result = await adminService.getOrders(page, limit);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur interne" });
  }
}

export async function changeRole(
  req: Request<{ userId: string }>,
  res: Response,
) {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (req.user?.userId === userId) {
      return res
        .status(400)
        .json({ error: "Vous ne pouvez pas modifier votre propre rôle" });
    }

    if (!Object.values(UserRole).includes(role)) {
      return res.status(400).json({
        error: `Rôle invalide. Valeurs possibles : ${Object.values(UserRole).join(", ")}`,
      });
    }

    const user = await adminService.updateRole(userId, role);

    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }

    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur interne" });
  }
}

export async function addProducts(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { name, currentPrice, description, imageUrl, stockQuantity } =
      req.body;

    if (typeof name !== "string" || name.trim() === "") {
      return res.status(404).json({ error: "Le nom est obligatoire" });
    }

    const isValidPrice = (v: unknown) =>
      typeof v === "number" && Number.isFinite(v) && v >= 0;

    if (!isValidPrice(currentPrice)) {
      return res.status(400).json({
        error: "basePrice et currentPrice doivent être des nombres positifs",
      });
    }

    if (
      stockQuantity !== undefined &&
      (!Number.isInteger(stockQuantity) || stockQuantity < 0)
    ) {
      return res
        .status(400)
        .json({ error: "stockQuantity doit être un entier positif ou nul" });
    }

    const initialStock = stockQuantity ?? 0;

    const product = await adminService.postProduct({
      name: name.trim(),
      description,
      imageUrl,
      stockQuantity,
      referenceStock: initialStock,
      currentPrice,
      previousPrice: currentPrice,
      basePrice: currentPrice,
      slug: adminService.generateProductSlug(name.trim()),
    });
    return res.status(201).json(product);
  } catch (err) {
    next(err);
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

export async function listPromoCodes(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const promoCodes = await adminService.getPromoCodes();
    return res.status(200).json({ promoCodes });
  } catch (error) {
    return next(error);
  }
}

export async function ajoutCodePromo(req: Request, res: Response) {
  const { code, type, amount, startsAt, expiresAt } = req.body ?? {};

  if (
    typeof code !== "string" ||
    !/^[A-Z0-9_-]{3,30}$/.test(code.trim().toUpperCase())
  ) {
    return res
      .status(400)
      .json({ error: "code invalide (3 à 30 caractères : A-Z, 0-9, _ ou -)" });
  }
  if (!["PERCENTAGE", "FIXED_AMOUNT"].includes(type)) {
    return res
      .status(400)
      .json({ error: "type doit être PERCENTAGE ou FIXED_AMOUNT" });
  }
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return res
      .status(400)
      .json({ error: "amount doit être un nombre positif et finit" });
  }
  if (type === "PERCENTAGE" && amount > 100) {
    return res
      .status(400)
      .json({ error: "Un pourcentage ne peut pas dépasser 100" });
  }

  const start = startsAt === undefined ? new Date() : new Date(startsAt);
  if (isNaN(start.getTime())) {
    return res
      .status(400)
      .json({ error: "startsAt doit être une date valide" });
  }

  if (expiresAt === undefined) {
    return res.status(400).json({ error: "expiresAt est obligatoire" });
  }
  const end = new Date(expiresAt);
  if (isNaN(end.getTime()) || end <= new Date()) {
    return res
      .status(400)
      .json({ error: "expiresAt doit être une date future valide" });
  }
  if (end <= start) {
    return res
      .status(400)
      .json({ error: "expiresAt doit être postérieure à startsAt" });
  }

  try {
    const discount = await adminService.ajoutCodePromo({
      code: code.trim().toUpperCase(),
      type,
      amount,
      startsAt: start,
      expiresAt: end,
    });
    return res.status(201).json(discount);
  } catch (err: any) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: "Ce code promo existe déjà" });
    }
    console.error(err);
    return res.status(500).json({ error: "Erreur interne" });
  }
}

export async function listPromoCode(req: Request, res: Response, next: NextFunction) {
  try {
        const codes = await adminService.getPromoCode();
        return res.status(200).json({ data: codes, total: codes.length });
    } catch (error) {
        return next(error);
    }
}

export async function deleteCodePromo(req: Request, res: Response, next: NextFunction) {
    const id = req.params.id;

    if (typeof id !== "string" || id.trim() === "") {
        return res.status(400).json({ error: "id invalide" });
    }
    try {
        const deleted = await adminService.deleteCodePromo(id);
        return res.status(200).json({ message: "Code promo supprimé", data: deleted });
    } catch (err: any) {
        if (err.code === "P2025") {
            return res.status(404).json({ error: "Code promo introuvable" });
        }
        return next(err);
    }
}

export async function toggleBan(
  req: Request<{ userId: string }>,
  res: Response,
) {
  try {
    const { userId } = req.params;
    const updatedUser = await adminService.toggleUserBan(userId);

    if (!updatedUser) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }

    if (req.user?.userId === userId) {
      return res
        .status(400)
        .json({ error: "Vous ne pouvez pas vous bannir vous-même" });
    }

    return res.json(updatedUser);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erreur interne" });
  }
}