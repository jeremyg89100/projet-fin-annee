export interface MailForgottenPasswordParams {
  tokenOrCode: string;
  nom: string;
  prenom: string;
}

export function buildMailForgottenPasswordHtml(
  params: MailForgottenPasswordParams,
): string;
