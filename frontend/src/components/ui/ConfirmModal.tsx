import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, KeyRound, Loader2 } from 'lucide-react';
import { emptyCode } from '../../utils/code';
import { CodeInput } from './CodeInput';
import { ModalFrame } from './ModalFrame';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Reçoit le code saisi quand `codeLength` est défini. */
  onConfirm: (code?: string) => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
  isDestructive?: boolean;
  /** Affiche des cases pour saisir un code de cette longueur. */
  codeLength?: number;
}

/** Fenêtre de confirmation simple, avec ou sans saisie de code. */
export function ConfirmModal(props: ConfirmModalProps) {
  if (!props.isOpen) return null;
  return <ModalContent {...props} />;
}

function ModalContent({
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Confirmer',
  cancelText = 'Annuler',
  isLoading = false,
  isDestructive = false,
  codeLength = 0,
}: ConfirmModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const withCode = codeLength > 0;
  const [digits, setDigits] = useState(() => emptyCode(codeLength));
  const cancelButton = useRef<HTMLButtonElement>(null);

  const code = digits.join('');
  const canConfirm = !isLoading && (!withCode || code.length === codeLength);

  useEffect(() => {
    if (!withCode) cancelButton.current?.focus();
  }, [withCode]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canConfirm) onConfirm(withCode ? code : undefined);
  };

  const Icon = withCode ? KeyRound : AlertTriangle;

  return (
    <ModalFrame
      onClose={onClose}
      onSubmit={handleSubmit}
      isBusy={isLoading}
      labelledBy={titleId}
      describedBy={descriptionId}
    >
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
          <CodeInput
            digits={digits}
            onChange={setDigits}
            className="confirm-modal__code"
            digitClassName="confirm-modal__digit"
            disabled={isLoading}
            autoFocus
          />
        )}
      </div>

      <div className="confirm-modal__footer">
        <button
          ref={cancelButton}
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
          disabled={!canConfirm}
        >
          {isLoading && <Loader2 className="confirm-modal__spinner" size={16} aria-hidden="true" />}
          {confirmText}
        </button>
      </div>
    </ModalFrame>
  );
}
