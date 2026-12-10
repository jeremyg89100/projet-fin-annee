export interface VerificationEmailJobData {
  recipientEmail: string;
  nom: string;
  prenom: string;
  tokenOrCode: string;
  type?: "REGISTER" | "FORGOT_PASSWORD" | "2FA" | "INVOICE";
  orderId?: string;
}
