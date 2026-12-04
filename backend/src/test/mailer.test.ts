import { describe, expect, it, vi, beforeEach } from "vitest";
import { Job, UnrecoverableError } from "bullmq";
import { isTemporarySmtpError } from "../lib/mailer.js";
import { buildMailRegisterHtml } from "../templates/mailRegister.js";
import {
  startVerificationEmailWorker,
  VerificationEmailJobData,
} from "../queues/checkEmail.queue.js";

const mockSendMail = vi.fn();
vi.mock("../lib/mailer.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/mailer.js")>();
  return {
    ...actual,
    getEmailTransporter: () => ({
      sendMail: mockSendMail,
    }),
  };
});

describe("isTemporarySmtpError (faut-il réessayer ?)", () => {
  it.each(["ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "EAI_AGAIN", "ESOCKET"])(
    "erreur réseau %s => temporaire",
    (code) => {
      expect(isTemporarySmtpError({ code })).toBe(true);
    },
  );

  it("réponse SMTP 4xx => temporaire", () => {
    expect(isTemporarySmtpError({ responseCode: 421 })).toBe(true);
  });

  it("réponse SMTP 5xx => permanente", () => {
    expect(isTemporarySmtpError({ responseCode: 550 })).toBe(false);
  });

  it("erreur inconnue ou vide => permanente", () => {
    expect(isTemporarySmtpError(new Error("boom"))).toBe(false);
    expect(isTemporarySmtpError(undefined)).toBe(false);
  });
});

describe("buildMailRegisterHtml", () => {
  it("contient le nom complet et le lien", () => {
    const html = buildMailRegisterHtml({
      nom: "Test",
      prenom: "Ana",
      tokenOrCode: "http://127.0.0.1:3000/verify?x=1",
    });
    expect(html).toContain("Ana Test");
    expect(html).toContain("http://127.0.0.1:3000/verify?x=1");
  });

  it("échappe le HTML (pas d’injection via le nom)", () => {
    const html = buildMailRegisterHtml({
      nom: "<script>alert(1)</script>",
      prenom: "Ana",
      tokenOrCode: "x",
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("worker e-mail de vérification", () => {
  beforeEach(() => {
    mockSendMail.mockClear();
  });

  const worker = startVerificationEmailWorker();
  // @ts-expect-error accès au handler interne du worker pour le unit test
  const processJob = worker.processFn.bind(worker);

  it("envoie le mail de vérification d’inscription (REGISTER)", async () => {
    await processJob({
      name: "send-verification-email",
      data: {
        recipientEmail: "ana@test.fr",
        nom: "Test",
        prenom: "Ana",
        tokenOrCode: "http://127.0.0.1:3000/verify?token=xyz",
        type: "REGISTER",
      },
    } as unknown as Job<VerificationEmailJobData>);

    expect(mockSendMail).toHaveBeenCalledTimes(1);
    expect(mockSendMail.mock.calls[0][0]).toMatchObject({
      to: "ana@test.fr",
      subject: "Vérifiez votre adresse email",
    });
    expect(mockSendMail.mock.calls[0][0].html).toContain(
      "http://127.0.0.1:3000/verify?token=xyz",
    );
  });

  it("envoie le mail de réinitialisation de mot de passe (FORGOT_PASSWORD)", async () => {
    await processJob({
      name: "send-reset-password-email",
      data: {
        recipientEmail: "ana@test.fr",
        nom: "Test",
        prenom: "Ana",
        tokenOrCode: "http://127.0.0.1:3000/reset-password?token=abc",
        type: "FORGOT_PASSWORD",
      },
    } as unknown as Job<VerificationEmailJobData>);

    expect(mockSendMail).toHaveBeenCalledTimes(1);
    expect(mockSendMail.mock.calls[0][0]).toMatchObject({
      to: "ana@test.fr",
      subject: "Réinitialisation de votre mot de passe",
    });
    expect(mockSendMail.mock.calls[0][0].html).toContain(
      "http://127.0.0.1:3000/reset-password?token=abc",
    );
  });

  it("envoie le mail de code de vérification 2FA (2FA)", async () => {
    await processJob({
      name: "send-2fa-code",
      data: {
        recipientEmail: "ana@test.fr",
        nom: "Test",
        prenom: "Ana",
        tokenOrCode: "123456",
        type: "2FA",
      },
    } as unknown as Job<VerificationEmailJobData>);

    expect(mockSendMail).toHaveBeenCalledTimes(1);
    expect(mockSendMail.mock.calls[0][0]).toMatchObject({
      to: "ana@test.fr",
      subject: "Votre code de vérification 2FA",
    });
    expect(mockSendMail.mock.calls[0][0].html).toContain("123456");
  });

  it("erreur temporaire : relance l’erreur telle quelle (BullMQ réessaiera)", async () => {
    const tempError = { code: "ETIMEDOUT" };
    mockSendMail.mockRejectedValueOnce(tempError);

    await expect(
      processJob({
        name: "send-verification-email",
        data: {
          recipientEmail: "ana@test.fr",
          nom: "Test",
          prenom: "Ana",
          tokenOrCode: "xyz",
        },
      } as unknown as Job<VerificationEmailJobData>),
    ).rejects.toEqual(tempError);
  });

  it("erreur permanente : UnrecoverableError (plus de nouvelle tentative)", async () => {
    const permError = { responseCode: 550, message: "User unknown" };
    mockSendMail.mockRejectedValueOnce(permError);

    await expect(
      processJob({
        name: "send-verification-email",
        data: {
          recipientEmail: "ana@test.fr",
          nom: "Test",
          prenom: "Ana",
          tokenOrCode: "xyz",
        },
      } as unknown as Job<VerificationEmailJobData>),
    ).rejects.toThrow(UnrecoverableError);
  });
});
