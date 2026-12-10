import { escape } from "node:querystring";

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildMailInvoiceHtml({
  prenom,
  nom,
  invoiceNumber,
  orderNumber,
  issuedAt,
  totalAmount,
  currency,
}) {
  const fullName = [prenom, nom].filter(Boolean).map(escapeHtml).join(" ");
  const greeting = fullName ? `Bonjour ${fullName},` : "Bonjour,";
  const safeInvoiceNumber = escapeHtml(invoiceNumber);
  const safeOrderNumber = escapeHtml(orderNumber);
  const dataObj = issuedAt instanceof Date ? issuedAt : new Date(issuedAt);
  const formattedDate = escapeHtml(dateObj.toLocaleDateString("fr-FR"));
  const formattedTotal = escapeHtml(
    `${Number(totalAmount).toFixed(2)} ${currency}`,
  );
  return `
    <div style="font-family: Arial, sans-serif; background-color: #111514; padding: 30px 16px;">
      <table align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #faf6f0; border-radius: 10px; overflow: hidden; border: 2px solid #c88956;">
        <tr>
          <td style="background-color: #15191b; padding: 24px 28px; border-bottom: 4px solid #c88956;">
            <h1 style="margin: 0; color: #f5efe6; font-size: 22px; letter-spacing: 1px;">STEAMCITY</h1>
            <p style="margin: 6px 0 0; color: #e4aa7a; font-size: 12px; letter-spacing: 1px;">
              LE DERNIER REFUGE — CONFIRMATION &amp; FACTURE
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding: 28px; color: #1d1a18;">
            <p style="margin: 0 0 14px; font-size: 16px;">${greeting}</p>
            <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.5; color: #4a433d;">
              Votre paiement a bien été validé par Stripe. Vous trouverez en pièce jointe la facture officielle au format PDF correspondant à votre commande.
            </p>

            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border: 1px solid #dfd4c5; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
              <tr>
                <td style="padding: 6px 12px; color: #6b635b; font-size: 14px;">Facture n°</td>
                <td style="padding: 6px 12px; text-align: right; font-weight: bold; font-size: 14px;">${safeInvoiceNumber}</td>
              </tr>
              <tr>
                <td style="padding: 6px 12px; color: #6b635b; font-size: 14px;">Commande</td>
                <td style="padding: 6px 12px; text-align: right; font-weight: bold; font-size: 14px;">${safeOrderNumber}</td>
              </tr>
              <tr>
                <td style="padding: 6px 12px; color: #6b635b; font-size: 14px;">Date</td>
                <td style="padding: 6px 12px; text-align: right; font-size: 14px;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 10px 12px 6px; border-top: 1px solid #dfd4c5; color: #1d1a18; font-weight: bold; font-size: 15px;">Total payé TTC</td>
                <td style="padding: 10px 12px 6px; border-top: 1px solid #dfd4c5; text-align: right; color: #b87333; font-weight: bold; font-size: 16px;">${formattedTotal}</td>
              </tr>
            </table>

            <p style="margin: 0; font-size: 13px; color: #6b635b; line-height: 1.5;">
              Vous pouvez également retrouver et télécharger cette facture à tout moment depuis votre espace personnel dans l&apos;onglet <strong>Mes commandes</strong>.
            </p>
          </td>
        </tr>
        <tr>
          <td style="background-color: #15191b; padding: 16px 28px; text-align: center; color: #b8afa4; font-size: 12px;">
            Merci pour votre confiance, survivant. — SteamCity
          </td>
        </tr>
      </table>
    </div>
  `;
}
