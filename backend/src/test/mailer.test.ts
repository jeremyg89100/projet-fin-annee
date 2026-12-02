import { describe, expect, it } from 'vitest';
import { isTemporarySmtpError } from '../lib/mailer.js';
import { buildMailRegisterHtml } from '../templates/mailRegister.js';

describe('isTemporarySmtpError (faut-il réessayer ?)', () => {
  it.each(['ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'EAI_AGAIN', 'ESOCKET'])(
    'erreur réseau %s => temporaire',
    (code) => {
      expect(isTemporarySmtpError({ code })).toBe(true);
    },
  );

  it('réponse SMTP 4xx => temporaire', () => {
    expect(isTemporarySmtpError({ responseCode: 421 })).toBe(true);
  });

  it('réponse SMTP 5xx => permanente', () => {
    expect(isTemporarySmtpError({ responseCode: 550 })).toBe(false);
  });

  it('erreur inconnue ou vide => permanente', () => {
    expect(isTemporarySmtpError(new Error('boom'))).toBe(false);
    expect(isTemporarySmtpError(undefined)).toBe(false);
  });
});

describe('buildMailRegisterHtml', () => {
  it('contient le nom complet et le lien', () => {
    const html = buildMailRegisterHtml({
      nom: 'Test',
      prenom: 'Ana',
      tokenOrCode: 'http://localhost:3000/verify?x=1',
    });
    expect(html).toContain('Ana Test');
    expect(html).toContain('http://localhost:3000/verify?x=1');
  });

  it('échappe le HTML (pas d’injection via le nom)', () => {
    const html = buildMailRegisterHtml({
      nom: '<script>alert(1)</script>',
      prenom: 'Ana',
      tokenOrCode: 'x',
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
