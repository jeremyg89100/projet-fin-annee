export interface MailRegisterParams {
  nom: string;
  prenom: string;
  tokenOrCode: string;
}

export function buildMailRegisterHtml(params: MailRegisterParams): string;
