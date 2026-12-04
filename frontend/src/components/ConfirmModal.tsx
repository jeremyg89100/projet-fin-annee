import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, KeyRound, Loader2 } from 'lucide-react';
import '../styles/confirm-modal.css';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (code?: string) => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
  isDestructive?: boolean;
  codeLength?: number;
}

export function ConfirmModal(props: Readonly<ConfirmModalProps>) {
  if (!props.isOpen) return null;
  return createPortal(<ConfirmModalContent {...props} />, document.body);
}

function ConfirmModalContent({
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Confirmer',
  cancelText = 'Annuler',
  isLoading = false,
  isDestructive = false,
  codeLength = 0,
}: Readonly<ConfirmModalProps>) {
  const titleId = useId();
  const descriptionId = useId();
  const withCode = codeLength > 0;

  const [digits, setDigits] = useState<string[]>(() => Array(codeLength).fill(''));
  const digitRefs = useRef<(HTMLInputElement | null)[]>([]);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const code = digits.join('');

  useEffect(() => {
    if (withCode) digitRefs.current[0]?.focus();
    else cancelRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [withCode, isLoading, onClose]);

  const changeDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    if (digit && index < codeLength - 1) digitRefs.current[index + 1]?.focus();
  };

  const handleDigitKey = (index: number, event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) digitRefs.current[index - 1]?.focus();
    if (event.key === 'ArrowLeft' && index > 0) digitRefs.current[index - 1]?.focus();
    if (event.key === 'ArrowRight' && index < codeLength - 1) digitRefs.current[index + 1]?.focus();
  };

  const pasteCode = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, codeLength);
    if (!pasted) return;
    event.preventDefault();
    const next = Array(codeLength).fill('');
    pasted.split('').forEach((digit, i) => (next[i] = digit));
    setDigits(next);
    digitRefs.current[Math.min(pasted.length, codeLength - 1)]?.focus();
  };

  const isConfirmDisabled = isLoading || (withCode && code.length !== codeLength);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isConfirmDisabled) return;
    onConfirm(withCode ? code : undefined);
  };

  const Icon = withCode ? KeyRound : AlertTriangle;

  return (
    <div
      className="confirm-modal"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isLoading) onClose();
      }}
    >
      <form
        className="confirm-modal__box"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onSubmit={handleSubmit}
      >
        <span className="confirm-modal__rivet confirm-modal__rivet--tl" aria-hidden="true" />
        <span className="confirm-modal__rivet confirm-modal__rivet--tr" aria-hidden="true" />
        <span className="confirm-modal__rivet confirm-modal__rivet--bl" aria-hidden="true" />
        <span className="confirm-modal__rivet confirm-modal__rivet--br" aria-hidden="true" />

        <div className="confirm-modal__body">
          <div className="confirm-modal__header">
            <span
              className={`confirm-modal__icon ${isDestructive ? 'confirm-modal__icon--danger' : ''}`}
              aria-hidden="true"
            >
              <Icon size={24} />
            </span>
            <div>
              <h2 id={titleId} className="confirm-modal__title">
                {title}
              </h2>
              <p id={descriptionId} className="confirm-modal__description">
                {description}
              </p>
            </div>
          </div>

          {withCode && (
            <div className="confirm-modal__code" role="group" aria-label={`Code à ${codeLength} chiffres`}>
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    digitRefs.current[index] = element;
                  }}
                  className="confirm-modal__digit"
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  maxLength={1}
                  placeholder="_"
                  value={digit}
                  onChange={(event) => changeDigit(index, event.target.value)}
                  onKeyDown={(event) => handleDigitKey(index, event)}
                  onPaste={pasteCode}
                  disabled={isLoading}
                  aria-label={`Chiffre ${index + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="confirm-modal__footer">
          <button
            ref={cancelRef}
            type="button"
            className="confirm-modal__button confirm-modal__button--ghost"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelText}
          </button>
          <button
            type="submit"
            className={`confirm-modal__button ${isDestructive ? 'confirm-modal__button--danger' : ''}`}
            disabled={isConfirmDisabled}
          >
            {isLoading && <Loader2 className="confirm-modal__spinner" size={16} aria-hidden="true" />}
            {confirmText}
          </button>
        </div>
      </form>
    </div>
  );
}