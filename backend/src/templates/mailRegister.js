// Échappe les caractères spéciaux pour éviter toute injection HTML dans le mail
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Construit le HTML du mail d'inscription en injectant nom, prenom et le lien (ou code).
 */
export function buildMailRegisterHtml({ nom, prenom, tokenOrCode }) {
  const fullName = escapeHtml(`${prenom} ${nom}`.trim());
  const verificationLink = escapeHtml(String(tokenOrCode).trim());

  return `
    <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 30px;">
      <table align="center" width="100%" style="max-width: 500px; background-color: #ffffff; border-radius: 8px; padding: 30px;">
        <tr>
          <td style="text-align: center;">
            <h1 style="color: #333333; margin-bottom: 10px;">Hello, ${fullName}</h1>
            <p style="color: #666666; font-size: 16px; margin-bottom: 30px;">
              Pour accéder au site, cliquez sur le bouton ci-dessous.
            </p>
            <a href="${verificationLink}"
               style="background-color: #4f46e5; color: #ffffff; padding: 14px 28px;
                      text-decoration: none; border-radius: 6px; font-size: 16px;
                      font-weight: bold; display: inline-block;">
              Vérifier mon e-mail
            </a>
            <p style="color: #999999; font-size: 12px; margin-top: 30px;">
              Si le bouton ne fonctionne pas, copiez et collez ce lien dans votre navigateur ::<br>
              <a href="${verificationLink}" style="color: #4f46e5;">${verificationLink}</a>
            </p>
          </td>
        </tr>
      </table>
    </div>
  `;
}
