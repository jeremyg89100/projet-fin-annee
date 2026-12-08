import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  downloadParamsSchema,
  userIdParamSchema,
} from "../schemas/invoice.schema.js";
import { getInvoiceDownload, getInvoicesByUser } from "./invoice.service.js";

export async function getUserInvoicesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = userIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Paramètre invalide",
        details: z.treeifyError(parsed.error),
      });
    }

    const isOwner = req.user?.userId === parsed.data.idUser;
    const isAdmin = req.user?.role === "ADMIN";
    if (!req.user || (!isOwner && !isAdmin)) {
      return res.status(403).json({
        error: "Accès interdit : vous ne pouvez consulter que vos factures.",
      });
    }

    const invoices = await getInvoicesByUser(parsed.data.idUser);
    return res.status(200).json({ invoices });
  } catch (error) {
    return next(error);
  }
}

export async function downloadInvoiceController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = downloadParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Paramètres invalides",
        details: z.treeifyError(parsed.error),
      });
    }

    const isOwner = req.user?.userId === parsed.data.userId;
    const isAdmin = req.user?.role === "ADMIN";
    if (!req.user || (!isOwner && !isAdmin)) {
      return res.status(403).json({
        error: "Accès interdit : cette facture ne vous appartient pas.",
      });
    }

    const { pdfBuffer, fileName } = await getInvoiceDownload(
      req.user.userId,
      parsed.data.invoiceId,
      req.user.role,
    );

    const safeFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeFileName}"`,
    );
    return res.status(200).send(pdfBuffer);
  } catch (error) {
    return next(error);
  }
}
