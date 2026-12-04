function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildMailForgottenPasswordHtml({ tokenOrCode, prenom, nom }) {
  const resetPasswordLink = escapeHtml(String(tokenOrCode).trim());

  const nameParts = [prenom, nom].filter(Boolean).map(escapeHtml);
  const fullName = nameParts.length > 0 ? nameParts.join(" ") : "";
  const greeting = fullName ? `Bonjour ${fullName},` : "Bonjour,";

  return `
    <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 30px;">
      <table align="center" width="100%" style="max-width: 500px; background-color: #ffffff; border-radius: 8px; padding: 30px;">
        <tr>
          <td style="text-align: center;">
            <h1 style="color: #333333; margin-bottom: 10px;">${greeting}</h1>
            <p style="color: #666666; font-size: 16px; margin-bottom: 30px;">
              Pour réinitialiser votre mot de passe, veuillez cliquer sur ce bouton.
            </p>
            <a href="${resetPasswordLink}"
               style="background-color: #4f46e5; color: #ffffff; padding: 14px 28px;
                      text-decoration: none; border-radius: 6px; font-size: 16px;
                      font-weight: bold; display: inline-block;">
              Réinitialiser votre mot de passe
            </a>
            <p style="color: #999999; font-size: 12px; margin-top: 30px;">
              Si le bouton ne fonctionne pas, veuillez cliquer sur ce lien :<br>
              <a href="${resetPasswordLink}" style="color: #4f46e5;">${resetPasswordLink}</a>
            </p>
          </td>
        </tr>
      </table>
    </div>
  `;
}
