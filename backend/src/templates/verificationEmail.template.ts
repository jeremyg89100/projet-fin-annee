export interface VerificationTemplateParams {
  nom: string;
  prenom: string;
  /** Code 2FA/vérification (ex: "482910") ou lien complet (ex: "https://.../verify?token=...") */
  tokenOrCode: string;
  /** Durée de validité affichée dans le mail (par défaut 15 min) */
  expiresInMinutes?: number;
}

export interface RenderedEmailTemplate {
  subject: string;
  html: string;
  text: string;
}

// Échappe les caractères spéciaux pour éviter toute injection HTML dans le mail
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

/**
 * Génère le contenu HTML (inline CSS compatible clients mail) + fallback texte brut
 * pour l'email de vérification de compte "La Colonie — Cendres et Vapeur".
 */
export function renderVerificationEmail({
  nom,
  prenom,
  tokenOrCode,
  expiresInMinutes = 15,
}: VerificationTemplateParams): RenderedEmailTemplate {
  const safePrenom = escapeHtml(prenom.trim());
  const safeNom = escapeHtml(nom.trim());
  const rawTokenOrCode = tokenOrCode.trim();
  const safeTokenOrCode = escapeHtml(rawTokenOrCode);
  const isLink = isHttpUrl(rawTokenOrCode);

  const subject = "La Colonie — Vérification de ton identité citoyenne";

  // Bloc central adapté selon qu'on reçoit un lien cliquable ou un code de vérification
  const actionBlockHtml = isLink
    ? `
      <p style="margin:0 0 20px;color:#c7bdb0;font-size:14px;line-height:1.6;">
        Clique sur le bouton ci-dessous pour valider ton inscription au registre de la colonie :
      </p>
      <div style="text-align:center;margin:28px 0;">
        <a
          href="${safeTokenOrCode}"
          style="display:inline-block;padding:14px 28px;background-color:#d99a67;color:#14110f;text-decoration:none;font-weight:bold;font-size:15px;border-radius:8px;border:1px solid #e4aa7a;"
        >
          Confirmer mon compte
        </a>
      </div>
      <p style="margin:0;color:#9e9488;font-size:12px;word-break:break-all;">
        Si le bouton ne fonctionne pas, copie ce lien dans ton navigateur :<br />
        <span style="color:#e4aa7a;">${safeTokenOrCode}</span>
      </p>
    `
    : `
      <p style="margin:0 0 16px;color:#c7bdb0;font-size:14px;line-height:1.6;">
        Saisis ce code de vérification pour confirmer ton accès à la colonie :
      </p>
      <div style="text-align:center;margin:24px 0;padding:18px;background-color:#101314;border:1px dashed #c88956;border-radius:8px;">
        <span style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#f4eee4;">
          ${safeTokenOrCode}
        </span>
      </div>
    `;

  const html = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:24px 12px;background-color:#0d1011;font-family:'Courier New',Courier,monospace;color:#f5efe6;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#15191b;border:2px solid #c88956;border-radius:10px;">
      <tr>
        <td style="padding:28px 24px 16px;border-bottom:1px solid #8c5a32;">
          <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#e4aa7a;font-weight:bold;">
            LE DERNIER REFUGE
          </p>
          <h1 style="margin:0;font-size:22px;color:#f5efe6;">
            La Colonie — Registre Citoyen
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <p style="margin:0 0 16px;font-size:15px;color:#f5efe6;">
            Bonjour <strong>${safePrenom} ${safeNom}</strong>,
          </p>
          ${actionBlockHtml}
          <p style="margin:24px 0 0;font-size:12px;color:#9e9488;line-height:1.5;">
            Ce ${isLink ? "lien" : "code"} expire dans ${expiresInMinutes} minutes.
            Si tu n'es pas à l'origine de cette demande, tu peux ignorer ce message.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 24px;border-top:1px solid #2b3235;font-size:12px;color:#9e9488;">
          La Colonie — Le dernier refuge (Cendres &amp; Vapeur)
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `Bonjour ${prenom.trim()} ${nom.trim()},`,
    "",
    isLink
      ? `Confirme ton compte La Colonie via ce lien : ${rawTokenOrCode}`
      : `Voici ton code de vérification La Colonie : ${rawTokenOrCode}`,
    "",
    `Ce ${isLink ? "lien" : "code"} expire dans ${expiresInMinutes} minutes.`,
    "Si tu n'es pas à l'origine de cette demande, ignore cet email.",
    "",
    "— La Colonie (Le dernier refuge)",
  ].join("\n");

  return { subject, html, text };
}
