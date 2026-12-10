export interface MailInvoiceParams {
  prenom: string;
  nom: string;
  invoiceNumber: string;
  orderNumber: string;
  issuedAt: Date;
  totalAmount: number;
  currency: string;
}

export function buildMailInvoiceHtml(params: MailInvoiceParams): string;
