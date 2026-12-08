import { useEffect, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import '../../styles/components/confirm-modal.css';

interface ModalFrameProps {
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  /** Bloque la fermeture (Échap, clic à côté) pendant un envoi. */
  isBusy?: boolean;
  labelledBy: string;
  describedBy?: string;
  /** Classe en plus sur la boîte (ex. une modale plus large). */
  className?: string;
  children: ReactNode;
}

/**
 * Cadre commun des fenêtres modales (fond, boîte à rivets, fermeture par Échap ou clic à côté).
 * Affiché dans <body> pour rester centré quelle que soit l'animation de la page.
 */
export function ModalFrame({
  onClose,
  onSubmit,
  isBusy = false,
  labelledBy,
  describedBy,
  className = '',
  children,
}: ModalFrameProps) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isBusy, onClose]);

  return createPortal(
    <div
      className="confirm-modal"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isBusy) onClose();
      }}
    >
      <form
        className={`confirm-modal__box ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        onSubmit={onSubmit}
        noValidate
      >
        <span className="confirm-modal__rivet confirm-modal__rivet--tl" aria-hidden="true" />
        <span className="confirm-modal__rivet confirm-modal__rivet--tr" aria-hidden="true" />
        <span className="confirm-modal__rivet confirm-modal__rivet--bl" aria-hidden="true" />
        <span className="confirm-modal__rivet confirm-modal__rivet--br" aria-hidden="true" />
        {children}
      </form>
    </div>,
    document.body,
  );
}
