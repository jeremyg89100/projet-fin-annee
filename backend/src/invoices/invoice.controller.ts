import type { NextFunction, Response } from "express";
import { z } from "zod";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";
import {
  getInvoiceDownload,
  getInvoicesByUser,
  InvoiceServiceError,
} from "./invoice.service.js";

const userIdParamSchema = z.object({
  idUser: z.uuid("idUser doit être un UUID valide"),
});

const downloadParamsSchema = z.object({
  userId: z.uuid("userId doit être un UUID Vvalide"),
  invoiceId: z.uuid("invoiceId doit être une UUID valide"),
});

export async function getUserInvoicesController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = userIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Paramètre Invalide",
        details: z.treeifyError(parsed.error),
      });
    }
    if (!req.user || req.user.userId !== parsed.data.idUser) {
      return res.status(403).json({
        error: "Accès interdit : Vous pouvez consulter que vos factures.",
      });
    }

    const invoices = await getInvoicesByUser(req.user.userId);
    return res.status(200).json({ invoices });
  } catch (error) {
    return next(error);
  }
}

export async function downloadInvoiceController(
  req: AuthenticatedRequest,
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

    if (!req.user || req.user.userId !== parsed.data.userId) {
      return res.status(403).json({
        error: "Accès interdit : cette facture ne vous appartient pas.",
      });
    }

    const { pdfBuffer, fileName } = await getInvoiceDownload(
      req.user.userId,
      parsed.data.invoiceId,
    );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    return res.status(200).send(pdfBuffer);
  } catch (error) {
    if (error instanceof InvoiceServiceError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return next(error);
  }
}
