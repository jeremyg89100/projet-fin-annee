import PDFDocument from "pdfkit";
import { prisma } from "../lib/prisma.js";

const VAT_RATE = 0.2;

export class InvoiceServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

function formatInvoiceNumber(orderNumber: string): string {
  return `FAC-${orderNumber}`;
}

function buildInvoicePdfBuffer(params: {
  invoiceNumber: string;
  issuedAt: Date;
  customerName: string;
  customerEmail: string;
  items: Array<{ productName: string; quantity: number; unitPrice: unknown }>;
  subtotalAmount: number;
  discountAmount: number;
  amountHT: number;
  amountTTC: number;
  currency: string;
  status: string;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(20).text("LA COLONIE");
    doc.fontSize(10).text("Le Refuge");
    doc.moveDown();

    doc.fontSize(15).text(`Facture n° ${params.invoiceNumber}`);
    doc
      .fontSize(10)
      .text(`Date d'émission : ${params.issuedAt.toLocaleDateString("fr-FR")}`);
    doc.text(`Statut : ${params.status}`);
    doc.text(`Client : ${params.customerName} (${params.customerEmail})`);
    doc.moveDown();

    doc.fontSize(12).text("Détail de la commande :", { underline: true });
    doc.moveDown(0.5);

    for (const item of params.items) {
      const lineTotal = Number(item.unitPrice) * item.quantity;
      doc
        .fontSize(10)
        .text(
          `-${item.productName} x${item.quantity} (${Number(item.unitPrice).toFixed(2)} ${params.currency}) = ${lineTotal.toFixed(2)} ${params.currency}`,
        );
    }

    doc.moveDown();
    doc
      .fontSize(10)
      .text(
        `Sous-total : ${params.subtotalAmount.toFixed(2)} ${params.currency}`,
      );
    if (params.discountAmount > 0) {
      doc.text(
        `Remise appliquée : -${params.discountAmount.toFixed(2)} ${params.currency}`,
      );
    }
    doc
      .fontSize(12)
      .text(`Prix HT : ${params.amountHT.toFixed(2)} ${params.currency}`);
  });
}
