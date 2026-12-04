export interface MailVerificationParams {
  prenom: string;
  nom: string;
  tokenOrCode: string;
}

export function buildMailVerificationHtml(
  params: MailVerificationParams,
): string;
