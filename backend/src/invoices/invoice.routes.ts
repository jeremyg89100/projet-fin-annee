import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  downloadInvoiceController,
  getUserInvoicesController,
} from "./invoice.controller.js";

const invoiceRouter = Router();

invoiceRouter.use(authMiddleware);

invoiceRouter.get("/:idUser", getUserInvoicesController);
invoiceRouter.get(
  "/:userId/invoice/:invoiceId/download",
  downloadInvoiceController,
);

export default invoiceRouter;
