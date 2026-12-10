import PDFDocument from "pdfkit";
import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import type { InvoicePdfParams } from "../schemas/invoice.schema.js";

const VAT_RATE = 0.2;

function formatInvoiceNumber(orderNumber: string): string {
  return `FAC-${orderNumber}`;
}

function buildInvoicePdfBuffer(params: InvoicePdfParams): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 45 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const colors = {
      dark: "#15191b",
      darkAlt: "#1f2629",
      copper: "#c88956",
      copperLight: "#e4aa7a",
      cream: "#faf6f0",
      border: "#dfd4c5",
      text: "#1d1a18",
      muted: "#6b635b",
      paidBg: "#1f4d36",
    };

    const pageWidth = doc.page.width; // 595.28 pt sur A4
    const margin = 45;
    const contentWidth = pageWidth - margin * 2;
    const footerY = doc.page.height - 85;
    const maxContentY = footerY - 20;
    const formatMoney = (val: number) => `${val.toFixed(2)} ${params.currency}`;

    // BANDEAU D'EN-TÊTE
    doc.rect(0, 0, pageWidth, 115).fill(colors.dark);
    doc.rect(0, 115, pageWidth, 4).fill(colors.copper);

    // Marque à gauche
    doc
      .fillColor("#f5efe6")
      .font("Helvetica-Bold")
      .fontSize(24)
      .text("STEAMCITY", margin, 30);
    doc
      .fillColor(colors.copperLight)
      .font("Helvetica")
      .fontSize(10)
      .text("LE DERNIER REFUGE — CENDRES & VAPEUR", margin, 60);
    doc
      .fillColor("#b8afa4")
      .fontSize(9)
      .text("Comptoir de la Zone Franche · Secteur Rouille", margin, 78);

    // Titre FACTURE + badge statut à droite
    doc
      .fillColor(colors.copperLight)
      .font("Helvetica-Bold")
      .fontSize(22)
      .text("FACTURE", margin, 26, { width: contentWidth, align: "right" });
    doc
      .fillColor("#f5efe6")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text(`N° ${params.invoiceNumber}`, margin, 54, {
        width: contentWidth,
        align: "right",
      });
    doc
      .fillColor("#c7bdb0")
      .font("Helvetica")
      .fontSize(9)
      .text(
        `Émise le ${params.issuedAt.toLocaleDateString("fr-FR")}`,
        margin,
        71,
        { width: contentWidth, align: "right" },
      );

    // Badge statut PAYÉE
    const badgeLabel = params.status === "PAID" ? "PAYÉE" : params.status;
    doc.roundedRect(pageWidth - margin - 78, 88, 78, 18, 4).fill(colors.paidBg);
    doc
      .fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(badgeLabel, pageWidth - margin - 78, 93, {
        width: 78,
        align: "center",
      });

    //  BLOCS ÉMETTEUR / CLIENT
    const infoTop = 142;

    // Émetteur (gauche)
    doc
      .fillColor(colors.copper)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text("ÉMETTEUR", margin, infoTop);
    doc
      .fillColor(colors.text)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("STEAMCITY — Comptoir Commercial", margin, infoTop + 16);
    doc
      .fillColor(colors.muted)
      .font("Helvetica")
      .fontSize(9.5)
      .text("Zone Franche, Secteur Rouille", margin, infoTop + 32)
      .text("contact@lacolonie.fr", margin, infoTop + 46)
      .text("TVA applicable : 20 %", margin, infoTop + 60);

    // Client (encadré à droite)
    const clientBoxX = margin + contentWidth * 0.52;
    const clientBoxW = contentWidth * 0.48;
    doc
      .roundedRect(clientBoxX, infoTop - 6, clientBoxW, 84, 6)
      .fillAndStroke(colors.cream, colors.copper);

    doc
      .fillColor(colors.copper)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text("FACTURÉ À", clientBoxX + 14, infoTop + 4);
    doc
      .fillColor(colors.text)
      .font("Helvetica-Bold")
      .fontSize(11.5)
      .text(params.customerName, clientBoxX + 14, infoTop + 20, {
        width: clientBoxW - 28,
      });
    doc
      .fillColor(colors.muted)
      .font("Helvetica")
      .fontSize(9.5)
      .text(params.customerEmail, clientBoxX + 14, infoTop + 38, {
        width: clientBoxW - 28,
      })
      .text(
        "Règlement : Carte bancaire (Stripe)",
        clientBoxX + 14,
        infoTop + 54,
        {
          width: clientBoxW - 28,
        },
      );

    //  TABLEAU DES ARTICLES
    const colArticle = margin + 12;
    const colQty = margin + 275;
    const colUnit = margin + 335;
    const colTotal = margin + 420;

    const drawTableHeader = (headerY: number) => {
      doc
        .roundedRect(margin, headerY, contentWidth, 28, 4)
        .fill(colors.darkAlt);
      doc.fillColor("#f5efe6").font("Helvetica-Bold").fontSize(9.5);
      doc.text("ARTICLE", colArticle, headerY + 9);
      doc.text("QTÉ", colQty, headerY + 9, { width: 45, align: "center" });
      doc.text("PRIX UNIT.", colUnit, headerY + 9, {
        width: 75,
        align: "right",
      });
      doc.text("TOTAL", colTotal, headerY + 9, { width: 75, align: "right" });
    };

    const tableTop = 255;
    drawTableHeader(tableTop);

    // Lignes du tableau
    let rowY = tableTop + 28;
    const rowHeight = 28;

    params.items.forEach((item, index) => {
      // Saut de page automatique avant de toucher la zone de pied de page
      if (rowY + rowHeight > maxContentY) {
        doc.addPage();
        drawTableHeader(margin);
        rowY = margin + 28;
      }

      const lineTotal = Number(item.unitPrice) * item.quantity;

      if (index % 2 === 1) {
        doc.rect(margin, rowY, contentWidth, rowHeight).fill(colors.cream);
      }

      doc
        .moveTo(margin, rowY + rowHeight)
        .lineTo(margin + contentWidth, rowY + rowHeight)
        .strokeColor(colors.border)
        .lineWidth(0.75)
        .stroke();

      doc.fillColor(colors.text).font("Helvetica").fontSize(10);
      doc.text(item.productName, colArticle, rowY + 9, { width: 255 });
      doc.text(String(item.quantity), colQty, rowY + 9, {
        width: 45,
        align: "center",
      });
      doc.text(formatMoney(Number(item.unitPrice)), colUnit, rowY + 9, {
        width: 75,
        align: "right",
      });
      doc
        .font("Helvetica-Bold")
        .text(formatMoney(lineTotal), colTotal, rowY + 9, {
          width: 75,
          align: "right",
        });

      rowY += rowHeight;
    });

    //  RÉCAPITULATIF FINANCIER
    const summaryX = margin + contentWidth - 225;
    const summaryW = 225;
    const summaryBlockHeight = params.discountAmount > 0 ? 155 : 135;
    let sumY = rowY + 24;

    if (sumY + summaryBlockHeight > maxContentY) {
      doc.addPage();
      sumY = margin + 10;
    }

    const drawSummaryRow = (label: string, value: string, isAccent = false) => {
      doc
        .fillColor(isAccent ? colors.copper : colors.muted)
        .font("Helvetica")
        .fontSize(10)
        .text(label, summaryX, sumY, { width: 120 });
      doc
        .fillColor(isAccent ? colors.copper : colors.text)
        .font("Helvetica-Bold")
        .fontSize(10)
        .text(value, summaryX + 120, sumY, { width: 105, align: "right" });
      sumY += 20;
    };

    drawSummaryRow("Sous-total", formatMoney(params.subtotalAmount));
    if (params.discountAmount > 0) {
      drawSummaryRow(
        "Remise appliquée",
        `-${formatMoney(params.discountAmount)}`,
        true,
      );
    }
    drawSummaryRow("Total HT", formatMoney(params.amountHT));
    drawSummaryRow(
      "TVA (20 %)",
      formatMoney(params.amountTTC - params.amountHT),
    );

    // Bandeau final TOTAL TTC
    sumY += 6;
    doc
      .roundedRect(summaryX - 10, sumY - 6, summaryW + 16, 32, 5)
      .fill(colors.dark);
    doc
      .fillColor("#f5efe6")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("TOTAL TTC", summaryX, sumY + 4, { width: 110 });
    doc
      .fillColor(colors.copperLight)
      .font("Helvetica-Bold")
      .fontSize(13)
      .text(formatMoney(params.amountTTC), summaryX + 110, sumY + 3, {
        width: 115,
        align: "right",
      });

    //  PIED DE PAGE
    doc
      .moveTo(margin, footerY)
      .lineTo(margin + contentWidth, footerY)
      .strokeColor(colors.copper)
      .lineWidth(1)
      .stroke();

    doc
      .fillColor(colors.muted)
      .font("Helvetica")
      .fontSize(8.5)
      .text(
        "Document officiel généré automatiquement — STEAMCITY (Le dernier refuge · Cendres & Vapeur).",
        margin,
        footerY + 12,
        { width: contentWidth, align: "center", lineBreak: false },
      )
      .text("Merci pour votre confiance, survivant.", margin, footerY + 25, {
        width: contentWidth,
        align: "center",
        lineBreak: false,
      });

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

interface OrderWithItemsForinvoice {
  orderNumber: string;
  createdAt: Date;
  customerName: string;
  customerEmail: string;
  subtotalAmount: unknown;
  discountAmount: unknown;
  totalAmount: unknown;
  currency: string;
  status: string;
  items: InvoicePdfParams["items"];
}

async function buildInvoicePdfForOrder(order: OrderWithItemsForinvoice) {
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
    discountAmount: Number(order.discountAmount),
    amountHT,
    amountTTC,
    currency: order.currency,
    status: order.status,
  });

  const fileName = `facture-${invoiceNumber}.pdf`;
  return {
    pdfBuffer,
    fileName,
    invoiceNumber,
    orderNumber: order.orderNumber,
    issuedAt: order.createdAt,
    totalAmount: amountTTC,
    currency: order.currency,
  };
}

export async function generateInvoicePdfForOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) {
    throw new AppError(404, "Facture Introuvable.", "INVOICE_NOT_FOUND");
  }

  if (order.status !== "PAID") {
    throw new AppError(
      400,
      "La facture n'est disponible que pour les commandes payées.",
      "ORDER_NOT_PAID",
    );
  }

  return buildInvoicePdfForOrder(order);
}

export async function getInvoiceDownload(
  authenticatedUserId: string,
  invoiceId: string,
  requesterRole?: string,
) {
  const order = await prisma.order.findUnique({
    where: { id: invoiceId },
    include: { items: true },
  });

  if (!order) {
    throw new AppError(404, "Facture introuvable.", "INVOICE_NOT_FOUND");
  }

  if (order.userId !== authenticatedUserId && requesterRole !== "ADMIN") {
    throw new AppError(
      403,
      "Accès refusé à cette facture.",
      "INVOICE_FORBIDDEN",
    );
  }

  if (order.status !== "PAID") {
    throw new AppError(
      400,
      "La facture n'est disponible que pour les commandes payées.",
      "ORDER_NOT_PAID",
    );
  }

  const { pdfBuffer, fileName } = await buildInvoicePdfForOrder(order);
  return { pdfBuffer, fileName };
}
