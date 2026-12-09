import { useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { resendTwoFactorCode, verifyTwoFactorCode } from "../../api/authApi";
import { setToken } from "../../api/tokenStorage";
import { CodeInput, type CodeInputHandle } from "../../components/ui/CodeInput";
import { emptyCode } from "../../utils/code";
import { PageHeader } from "../../components/ui/PageHeader";
import { useCountdown } from "../../hooks/useCountdown";
import { PATHS } from "../../routes/paths";
import type { PendingAuthState } from "../../types/auth";
import { getErrorMessage } from "../../utils/errors";
import "../../styles/pages/two-factor.css";

const CODE_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 30;

/** Saisie du code à 6 chiffres envoyé par mail quand l'A2F est activée. */
export function TwoFactorPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    email = "",
    userId = "",
    rememberMe = false,
  } = (location.state as PendingAuthState | null) ?? {};

  const [digits, setDigits] = useState(() => emptyCode(CODE_LENGTH));
  const codeInput = useRef<CodeInputHandle>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const cooldown = useCountdown();
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);

  const code = digits.join("");

  const handleDigitsChange = (nextDigits: string[]) => {
    setDigits(nextDigits);
    setVerifyError(null);
  };

  const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isVerifying) return;

    if (code.length !== CODE_LENGTH) {
      setVerifyError(`Le code doit contenir ${CODE_LENGTH} chiffres.`);
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);
    try {
      const { token } = await verifyTwoFactorCode(userId, code);
      if (token) setToken(token, rememberMe);
      navigate(PATHS.dashboard, { replace: true });
    } catch (error) {
      setVerifyError(getErrorMessage(error));
      setDigits(emptyCode(CODE_LENGTH));
      codeInput.current?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (isResending || cooldown.isRunning) return;
    setIsResending(true);
    setResendMessage(null);
    setResendError(null);

    try {
      await resendTwoFactorCode(userId);
      setResendMessage(
        email
          ? `Un nouveau code a été envoyé à ${email}.`
          : "Un nouveau code a été envoyé.",
      );
      cooldown.start(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      setResendError(getErrorMessage(error));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Le dernier refuge" title="Double authentification" />

      <div className="contenu code-a2f">
        {!userId ? (
          <section className="carte rivete code-a2f__carte">
            <span className="rivets" aria-hidden="true" />
            <p className="code-a2f__texte">
              Aucune connexion en cours. Reconnecte-toi pour recevoir un code.
            </p>
            <Link
              to={PATHS.login}
              className="bouton bouton--plein bouton--large"
            >
              Se connecter
            </Link>
          </section>
        ) : (
          <section
            className="carte rivete code-a2f__carte"
            aria-labelledby="two-factor-title"
          >
            <span className="rivets" aria-hidden="true" />

            <form
              className="code-a2f__formulaire"
              onSubmit={handleVerify}
              noValidate
              aria-busy={isVerifying}
            >
              <div className="code-a2f__panneau">
                <h2 id="two-factor-title" className="code-a2f__titre">
                  Saisissez votre code de vérification reçu par mail
                </h2>
                {email && <p className="code-a2f__email">{email}</p>}

                <CodeInput
                  ref={codeInput}
                  digits={digits}
                  onChange={handleDigitsChange}
                  className="code-a2f__plateau"
                  digitClassName="code-a2f__case"
                  invalid={Boolean(verifyError)}
                  autoFocus
                />
              </div>

              {verifyError && (
                <p className="code-a2f__erreur" role="alert">
                  {verifyError}
                </p>
              )}

              <button
                type="submit"
                className="bouton bouton--plein bouton--large"
                disabled={isVerifying}
              >
                {isVerifying ? "Vérification…" : "Valider le code"}
              </button>
            </form>

            <hr className="separateur" />

            <div className="code-a2f__renvoi">
              <p className="code-a2f__aide">
                Tu n'as rien reçu ? Pense à regarder dans tes spams.
              </p>
              <button
                type="button"
                className="bouton bouton--pointille bouton--large"
                onClick={handleResend}
                disabled={isResending || cooldown.isRunning}
              >
                {isResending
                  ? "Envoi en cours…"
                  : cooldown.isRunning
                    ? `Renvoyer le code (${cooldown.secondsLeft} s)`
                    : "Renvoyer le code"}
              </button>
              {resendMessage && (
                <p className="code-a2f__succes" role="status">
                  {resendMessage}
                </p>
              )}
              {resendError && (
                <p className="code-a2f__erreur" role="alert">
                  {resendError}
                </p>
              )}
            </div>

            <Link to={PATHS.login} className="code-a2f__retour">
              Retour à la connexion
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
