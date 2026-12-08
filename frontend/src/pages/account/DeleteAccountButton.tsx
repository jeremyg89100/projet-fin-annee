import { useId, useState, type SyntheticEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Loader2 } from "lucide-react";
import { deleteAccount } from "../../api/accountApi";
import { isApiError } from "../../api/client";
import { clearToken } from "../../api/tokenStorage";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { PATHS } from "../../routes/paths";
import { clearCart } from "../../services/cartService";
import { getErrorMessage } from "../../utils/errors";

export function DeleteAccountButton() {
  const navigate = useNavigate();
  const titleId = useId();
  const descriptionId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openModal = () => {
    setPassword("");
    setError(null);
    setIsOpen(true);
  };

  const closeModal = () => {
    if (isDeleting) return;
    setIsOpen(false);
    setPassword("");
    setError(null);
  };

  const handleConfirm = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isDeleting || !password) return;

    setIsDeleting(true);
    setError(null);

    try {
      await deleteAccount(password);
      clearToken();
      await clearCart().catch(() => {});
      navigate(PATHS.login, { replace: true });
    } catch (deleteError) {
      if (isApiError(deleteError, 401)) {
        clearToken();
        navigate(PATHS.login, { replace: true });
        return;
      }
      setError(
        getErrorMessage(deleteError, "Impossible de supprimer le compte."),
      );
      setIsDeleting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="bouton bouton--pointille"
        onClick={openModal}
      >
        Supprimer mon compte
      </button>

      {isOpen && (
        <ModalFrame
          onClose={closeModal}
          onSubmit={handleConfirm}
          isBusy={isDeleting}
          labelledBy={titleId}
          describedBy={descriptionId}
        >
          <div className="confirm-modal__body">
            <div className="confirm-modal__header">
              <span
                className="confirm-modal__icon confirm-modal__icon--danger"
                aria-hidden="true"
              >
                <AlertTriangle size={24} />
              </span>
              <div>
                <h2 id={titleId} className="confirm-modal__title">
                  Supprimer le compte
                </h2>
                <p id={descriptionId} className="confirm-modal__description">
                  Votre compte ainsi que toutes vos données seront supprimées et
                  ne pourront être récupérées. Êtes-vous sûr de vouloir
                  continuer ?
                </p>
              </div>
            </div>

            <div className="confirm-modal__field">
              <label htmlFor="delete-account-password">
                Confirme avec ton mot de passe
              </label>
              <input
                id="delete-account-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={isDeleting}
                autoFocus
              />
            </div>

            {error && (
              <p
                className="confirm-modal__message confirm-modal__message--error"
                role="alert"
              >
                {error}
              </p>
            )}
          </div>

          <div className="confirm-modal__footer">
            <button
              type="button"
              className="confirm-modal__button confirm-modal__button--ghost"
              onClick={closeModal}
              disabled={isDeleting}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="confirm-modal__button confirm-modal__button--danger"
              disabled={isDeleting || !password}
            >
              {isDeleting && (
                <Loader2
                  className="confirm-modal__spinner"
                  size={16}
                  aria-hidden="true"
                />
              )}
              Ok
            </button>
          </div>
        </ModalFrame>
      )}
    </>
  );
}
