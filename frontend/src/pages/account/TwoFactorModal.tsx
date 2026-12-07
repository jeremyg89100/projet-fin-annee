import { useId, useRef, useState, type FormEvent } from 'react';
import { KeyRound, Loader2, Lock } from 'lucide-react';
import { toggleTwoFactor } from '../../api/accountApi';
import { resendTwoFactorCode, verifyTwoFactorCode } from '../../api/authApi';
import { isApiError } from '../../api/client';
import { CodeInput, type CodeInputHandle } from '../../components/ui/CodeInput';
import { ModalFrame } from '../../components/ui/ModalFrame';
import { useCountdown } from '../../hooks/useCountdown';
import { emptyCode } from '../../utils/code';
import { getErrorMessage } from '../../utils/errors';

const CODE_LENGTH = 6;
const RESEND_DELAY_SECONDS = 30;

type Step = 'password' | 'code';

interface TwoFactorModalProps {
  userId: string;
  isEnabled: boolean;
  onClose: () => void;
  /** Appelé avec le nouvel état de l'A2F une fois le changement enregistré. */
  onToggled: (isEnabled: boolean) => void;
}

/**
 * Changement de l'A2F en deux étapes :
 * 1. mot de passe → envoi d'un code par mail ;
 * 2. code à 6 chiffres (avec renvoi possible) → enregistrement du changement.
 */
export function TwoFactorModal({ userId, isEnabled, onClose, onToggled }: TwoFactorModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const codeInput = useRef<CodeInputHandle>(null);
  const resendCooldown = useCountdown();

  const [step, setStep] = useState<Step>('password');
  const [password, setPassword] = useState('');
  const [digits, setDigits] = useState(() => emptyCode(CODE_LENGTH));
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const code = digits.join('');
  const action = isEnabled ? 'désactiver' : 'activer';

  const run = async (task: () => Promise<void>) => {
    setIsBusy(true);
    setError(null);
    try {
      await task();
    } finally {
      setIsBusy(false);
    }
  };

  const sendCode = async () => {
    await resendTwoFactorCode(userId);
    resendCooldown.start(RESEND_DELAY_SECONDS);
  };

  const submitPassword = () =>
    run(async () => {
      try {
        await sendCode();
        setNotice(null);
        setStep('code');
      } catch (sendError) {
        setError(getErrorMessage(sendError, "Impossible d'envoyer le mail, réessaie."));
      }
    });

  const submitCode = () =>
    run(async () => {
      try {
        await verifyTwoFactorCode(userId, code);
      } catch (codeError) {
        setError(getErrorMessage(codeError, 'Code incorrect ou expiré.'));
        setDigits(emptyCode(CODE_LENGTH));
        codeInput.current?.focus();
        return;
      }

      try {
        onToggled(await toggleTwoFactor(password));
        onClose();
      } catch (toggleError) {
        if (isApiError(toggleError, 400)) {
          setPassword('');
          setDigits(emptyCode(CODE_LENGTH));
          setStep('password');
        }
        setError(getErrorMessage(toggleError));
      }
    });

  const resend = () =>
    run(async () => {
      try {
        await sendCode();
        setDigits(emptyCode(CODE_LENGTH));
        setNotice('Un nouveau mail vient de partir.');
        codeInput.current?.focus();
      } catch (sendError) {
        setNotice(null);
        setError(getErrorMessage(sendError, "Impossible de renvoyer le mail, réessaie dans un instant."));
      }
    });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;
    if (step === 'password' && password) void submitPassword();
    if (step === 'code' && code.length === CODE_LENGTH) void submitCode();
  };

  const canSubmit = !isBusy && (step === 'password' ? password.length > 0 : code.length === CODE_LENGTH);
  const Icon = step === 'password' ? Lock : KeyRound;

  return (
    <ModalFrame onClose={onClose} onSubmit={handleSubmit} isBusy={isBusy} labelledBy={titleId} describedBy={descriptionId}>
      <div className="confirm-modal__body">
        <div className="confirm-modal__header">
          <span className="confirm-modal__icon" aria-hidden="true">
            <Icon size={24} />
          </span>
          <div>
            <h2 id={titleId} className="confirm-modal__title">
              {step === 'password' ? `${isEnabled ? 'Désactiver' : 'Activer'} l'A2F` : 'Vérifie tes mails'}
            </h2>
            <p id={descriptionId} className="confirm-modal__description">
              {step === 'password'
                ? `Saisis ton mot de passe pour ${action} l'authentification à deux facteurs. Un code te sera ensuite envoyé par mail.`
                : `Saisis le code à ${CODE_LENGTH} chiffres reçu par mail pour ${action} l'A2F.`}
            </p>
          </div>
        </div>

        {step === 'password' ? (
          <div className="confirm-modal__field">
            <label htmlFor="two-factor-password">Mot de passe</label>
            <input
              id="two-factor-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={isBusy}
              autoFocus
            />
          </div>
        ) : (
          <>
            <CodeInput
              ref={codeInput}
              digits={digits}
              onChange={setDigits}
              className="confirm-modal__code"
              digitClassName="confirm-modal__digit"
              disabled={isBusy}
              invalid={Boolean(error)}
              autoFocus
            />
            <p className="confirm-modal__resend">
              Rien reçu ?{' '}
              <button
                type="button"
                className="confirm-modal__link"
                onClick={() => void resend()}
                disabled={isBusy || resendCooldown.isRunning}
              >
                {resendCooldown.isRunning ? `Renvoyer un mail (${resendCooldown.secondsLeft} s)` : 'Renvoyer un mail'}
              </button>
            </p>
          </>
        )}

        {error && (
          <p className="confirm-modal__message confirm-modal__message--error" role="alert">
            {error}
          </p>
        )}
        {notice && !error && (
          <p className="confirm-modal__message" role="status">
            {notice}
          </p>
        )}
      </div>

      <div className="confirm-modal__footer">
        <button
          type="button"
          className="confirm-modal__button confirm-modal__button--ghost"
          onClick={onClose}
          disabled={isBusy}
        >
          Annuler
        </button>
        <button type="submit" className="confirm-modal__button" disabled={!canSubmit}>
          {isBusy && <Loader2 className="confirm-modal__spinner" size={16} aria-hidden="true" />}
          {step === 'password' ? 'Recevoir le code' : 'Confirmer'}
        </button>
      </div>
    </ModalFrame>
  );
}
