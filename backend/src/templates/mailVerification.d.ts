export interface MailVerificationParams {
  email: string;
  tokenOrCode: string;
}

export function buildMailVerificationHtml(params: MailVerificationParams): string;
