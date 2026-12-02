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
 * Construit le HTML du mail de verification
 */
export async function buildMailVerificationHtml({ email, tokenOrCode }) {
    const normalizeEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
        where: {email: normalizeEmail},
        select: {
            firstName: true,
            lastName: true,
        },
    });
    if (!user) {
        throw new Error('Utilisateur introuvable');
    }

    const fullName = '${user.firstName} ${user.lastName}';
    const verificationLink = escapeHtml(String(tokenOrCode).trim());

    return `
        <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 30px;">
            <table align="center" width="100%" style="max-width: 500px; background-color: #ffffff; border-radius: 8px; padding: 30px;">
                <tr>
                    <td style="text-align: center;">
                        <h1 style="color: #333333; margin-bottom: 10px;">Hello, ${escapeHtml(fullName)}</h1>
                            <p style="color: #666666; font-size: 16px; margin-bottom: 30px;">
                                Utilisez le code ci-dessous pour vérifier votre adresse e-mail.
                            </p>
                            <div style="background-color: #f0efff; border: 2px dashed #4f46e5; border-radius: 8px;
                                padding: 18px 24px; display: inline-block;">
                                <span style="font-family: 'Courier New', monospace; font-size: 36px; font-weight: bold;
                                    letter-spacing: 8px; color: #4f46e5;">
                                    ${escapeHtml(verificationLink)}
                                </span>
                            </div>
                            <p style="color: #666666; font-size: 14px; margin-top: 30px;">
                                Ce code expire dans <strong>10 minutes</strong>.
                            </p>
                            <p style="color: #999999; font-size: 12px; margin-top: 20px;">
                                Si vous n'avez pas demandé ce code, vous pouvez ignorer cet e-mail en toute sécurité.
                            </p>
                    </td>
                </tr>
            </table>
        </div>
        `;
    }
