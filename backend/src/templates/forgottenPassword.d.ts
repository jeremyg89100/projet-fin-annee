export interface MailForgottenPasswordParams {
  tokenOrCode: string;
}

export function buildMailForgottenPasswordHtml(params: MailForgottenPasswordParams): string;
