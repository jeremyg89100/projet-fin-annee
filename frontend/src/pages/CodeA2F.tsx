import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { resend2FA, verify2FACode } from '../services/authService';
import { setToken } from '../services/session';
import '../styles/code-a2f.css';

const LONGUEUR_CODE = 6;
const RESEND_COOLDOWN_S = 30;

type EtatNavigation = { email?: string; userId?: string } | null;

function messageErreur(error: unknown): string {
  return error instanceof Error ? error.message : 'Erreur réseau, réessaie plus tard.';
}

export default function CodeA2F() {
  const location = useLocation();
  const navigate = useNavigate();
  const etat = location.state as EtatNavigation;
  const email = etat?.email ?? '';
  const userId = etat?.userId ?? '';

  const [chiffres, setChiffres] = useState<string[]>(Array(LONGUEUR_CODE).fill(''));
  const champs = useRef<(HTMLInputElement | null)[]>([]);

  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const code = chiffres.join('');

  useEffect(() => {
    champs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const changerChiffre = (index: number, valeur: string) => {
    const chiffre = valeur.replace(/\D/g, '').slice(-1);
    const suivants = [...chiffres];
    suivants[index] = chiffre;
    setChiffres(suivants);
    setVerifyError(null);
    if (chiffre && index < LONGUEUR_CODE - 1) champs.current[index + 1]?.focus();
  };

  const toucheChiffre = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !chiffres[index] && index > 0) {
      champs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) champs.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < LONGUEUR_CODE - 1) champs.current[index + 1]?.focus();
  };

  const collerCode = (e: ClipboardEvent<HTMLInputElement>) => {
    const colle = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, LONGUEUR_CODE);
    if (!colle) return;
    e.preventDefault();
    const suivants = Array(LONGUEUR_CODE).fill('');
    colle.split('').forEach((c, i) => (suivants[i] = c));
    setChiffres(suivants);
    setVerifyError(null);
    champs.current[Math.min(colle.length, LONGUEUR_CODE - 1)]?.focus();
  };

  const verifierCode = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isVerifying) return;

    if (code.length !== LONGUEUR_CODE) {
      setVerifyError(`Le code doit contenir ${LONGUEUR_CODE} chiffres.`);
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);

    try {
      const reponse = await verify2FACode({ userId, code });
      if (reponse.token) setToken(reponse.token);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setVerifyError(messageErreur(error));
      setChiffres(Array(LONGUEUR_CODE).fill(''));
      champs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const renvoyerCode = async () => {
    if (isResending || cooldown > 0) return;

    setIsResending(true);
    setResendMessage(null);
    setResendError(null);

    try {
      await resend2FA({ userId });
      setResendMessage(email ? `Un nouveau code a été envoyé à ${email}.` : 'Un nouveau code a été envoyé.');
      setCooldown(RESEND_COOLDOWN_S);
    } catch (error) {
      setResendError(messageErreur(error));
    } finally {
      setIsResending(false);
    }
  };

  if (!userId) {
    return (
      <main className="contenu-page">
        <div className="entete-page">
          <p className="surtitre">Le dernier refuge</p>
          <h1 className="titre-page">Double authentification</h1>
        </div>
        <div className="contenu code-a2f">
          <section className="carte rivete code-a2f__carte">
            <span className="rivets" aria-hidden="true" />
            <p className="code-a2f__texte">Aucune connexion en cours. Reconnecte-toi pour recevoir un code.</p>
            <Link to="/connexion" className="bouton bouton--plein bouton--large">
              Se connecter
            </Link>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <p className="surtitre">Le dernier refuge</p>
        <h1 className="titre-page">Double authentification</h1>
      </div>

      <div className="contenu code-a2f">
        <section className="carte rivete code-a2f__carte" aria-labelledby="code-a2f-titre">
          <span className="rivets" aria-hidden="true" />

          <h2 id="code-a2f-titre" className="titre-carte">
            Entre ton code
          </h2>
          <p className="code-a2f__texte">
            Un code à {LONGUEUR_CODE} chiffres a été envoyé
            {email ? (
              <>
                {' '}à
                <br />
                <strong className="code-a2f__email">{email}</strong>
              </>
            ) : (
              ' sur ton adresse mail.'
            )}
          </p>

          <form className="code-a2f__formulaire" onSubmit={verifierCode} noValidate aria-busy={isVerifying}>
            <div className="code-a2f__cases" role="group" aria-label={`Code à ${LONGUEUR_CODE} chiffres`}>
              {chiffres.map((chiffre, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    champs.current[index] = el;
                  }}
                  className="code-a2f__case"
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  maxLength={1}
                  value={chiffre}
                  onChange={(e) => changerChiffre(index, e.target.value)}
                  onKeyDown={(e) => toucheChiffre(index, e)}
                  onPaste={collerCode}
                  aria-label={`Chiffre ${index + 1}`}
                  aria-invalid={Boolean(verifyError)}
                />
              ))}
            </div>

            {verifyError && (
              <p className="code-a2f__erreur" role="alert">
                {verifyError}
              </p>
            )}

            <button type="submit" className="bouton bouton--plein bouton--large" disabled={isVerifying}>
              {isVerifying ? 'Vérification…' : 'Valider le code'}
            </button>
          </form>

          <hr className="separateur" />

          <div className="code-a2f__renvoi">
            <p className="code-a2f__aide">Tu n'as rien reçu ? Pense à regarder dans tes spams.</p>
            <button
              type="button"
              className="bouton bouton--pointille bouton--large"
              onClick={renvoyerCode}
              disabled={isResending || cooldown > 0}
            >
              {isResending
                ? 'Envoi en cours…'
                : cooldown > 0
                  ? `Renvoyer le code (${cooldown} s)`
                  : 'Renvoyer le code'}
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

          <Link to="/connexion" className="code-a2f__retour">
            Retour à la connexion
          </Link>
        </section>
      </div>
    </main>
  );
}