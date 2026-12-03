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
      .fontSize(11)
      .text(`Prix HT : ${params.amountHT.toFixed(2)} ${params.currency}`);
    doc.text(
      `TVA (20%) : ${(params.amountTTC - params.amountHT).toFixed(2)} ${params.currency}`,
    );
    doc
      .fontSize(13)
      .text(`Total TTC : ${params.amountTTC.toFixed(2)} ${params.currency}`);

    doc.end();
  });
}

export async function getInvoicesByUser(userId: string) {
  const paidOrders = await prisma.order.findMany({
    where: { userId, status: "PAID" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      orderNumber: true,
      createdAt: true,
      subtotalAmount: true,
      discountAmount: true,
      totalAmount: true,
      currency: true,
      status: true,
    },
  });

  return paidOrders.map((order) => {
    const amountTTC = Number(order.totalAmount);
    const amountHT = Number((amountTTC / (1 + VAT_RATE)).toFixed(2));
    return {
      id: order.id,
      invoiceNumber: formatInvoiceNumber(order.orderNumber),
      issuedAt: order.createdAt,
      amountHT,
      amountTTC,
      discountAmount: Number(order.discountAmount),
      currency: order.currency,
      status: order.status,
    };
  });
}

export async function getInvoiceDownload(
  authenticatedUserId: string,
  invoiceId: string,
) {
  const order = await prisma.order.findUnique({
    where: { id: invoiceId },
    include: { items: true },
  });

  if (!order) {
    throw new InvoiceServiceError("Facture Introuvable.", 404);
  }

  if (order.userId !== authenticatedUserId) {
    throw new InvoiceServiceError("Accès refusé à cette facture.", 403);
  }

  if (order.status !== "PAID") {
    throw new InvoiceServiceError(
      "La facture n'est disponible que pour les commandes payées",
      400,
    );
  }

  const invoiceNumber = formatInvoiceNumber(order.orderNumber);
  const amountTTC = Number(order.totalAmount);
  const amountHT = Number((amountTTC / (1 + VAT_RATE)).toFixed(2));

  const pdfBuffer = await buildInvoicePdfBuffer({
    invoiceNumber,
    issuedAt: order.createdAt,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    items: order.items,
    subtotalAmount: Number(order.subtotalAmount),
    discountAmount: Number(order.subtotalAmount),
    amountHT,
    amountTTC,
    currency: order.currency,
    status: order.status,
  });

  const fileName = `facture-${invoiceNumber}.pdf`;
  return { pdfBuffer, fileName };
}
