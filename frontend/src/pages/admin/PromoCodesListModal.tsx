import { type FormEvent, useId, useState } from "react";
import { Ban, Loader2, TicketPercent, Trash2 } from "lucide-react";
import {
  deletePromoCode,
  desactivatePromoCode,
  getPromoCodes,
} from "../../api/adminApi";
import { ConfirmModal } from "../../components/ui/ConfirmModal";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { useAsyncData } from "../../hooks/useAsyncData";
import type { PromoCode } from "../../types/promoCode";
import { getErrorMessage } from "../../utils/errors";

interface PendingPromoAction {
  type: "desactivate" | "delete";
  promo: PromoCode;
}

function formatDiscount(promo: PromoCode): string {
  const numericAmount = Number(promo.amount);
  if (promo.type === "PERCENTAGE") {
    return `-${numericAmount}%`;
  }
  return `-${numericAmount.toFixed(2).replace(".", ",")} €`;
}

function formatDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getPromoStatus(promo: PromoCode): string {
  const now = new Date();
  const start = new Date(promo.startsAt);
  const end = new Date(promo.expiresAt);

  if (end <= now) return "Expiré";
  if (!promo.isActive) return "Inactif";
  if (start > now) return "À venir";
  return "Actif";
}

interface PromoCodesListModalProps {
  onClose: () => void;
}

export function PromoCodesListModal({ onClose }: PromoCodesListModalProps) {
  const titleId = useId();
  const {
    data: promoCodes,
    error,
    isLoading,
    setData: setPromoCodes,
  } = useAsyncData(() => getPromoCodes(), []);
  const [pendingAction, setPendingAction] = useState<PendingPromoAction | null>(
    null,
  );
  const [isActing, setIsActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const codes = promoCodes ?? [];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onClose();
  };

  const closeConfirmModal = () => {
    if (!isActing) {
      setPendingAction(null);
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingAction || isActing) return;

    const { type, promo } = pendingAction;
    setActionError(null);
    setIsActing(true);

    try {
      if (type === "desactivate") {
        await desactivatePromoCode(promo.id);
        setPromoCodes((current) =>
          current
            ? current.map((item) =>
                item.id === promo.id ? { ...item, isActive: false } : item,
              )
            : current,
        );
      } else {
        await deletePromoCode(promo.id);
        setPromoCodes((current) =>
          current ? current.filter((item) => item.id !== promo.id) : current,
        );
      }
      setPendingAction(null);
    } catch (err) {
      const fallback =
        type === "desactivate"
          ? "Impossible de désactiver ce code promo."
          : "Impossible de supprimer ce code promo.";
      setActionError(getErrorMessage(err, fallback));
      setPendingAction(null);
    } finally {
      setIsActing(false);
    }
  };

  let confirmTitle = "";
  let confirmDescription = "";
  let confirmText = "Confirmer";
  let isDestructive = false;

  if (pendingAction?.type === "desactivate") {
    confirmTitle = "Désactiver ce code promo ?";
    confirmDescription = `Le code « ${pendingAction.promo.code} » ne pourra plus être utilisé dans le panier.`;
    confirmText = "Désactiver";
  } else if (pendingAction?.type === "delete") {
    confirmTitle = "Supprimer ce code promo ?";
    confirmDescription = `Le code « ${pendingAction.promo.code} » sera supprimé définitivement. Cette action est irréversible.`;
    confirmText = "Supprimer";
    isDestructive = true;
  }

  return (
    <>
      <ModalFrame
        onClose={onClose}
        onSubmit={handleSubmit}
        isBusy={isLoading || isActing || pendingAction !== null}
        labelledBy={titleId}
        className="confirm-modal__box--formulaire"
      >
        <div className="confirm-modal__body">
          <div className="confirm-modal__header">
            <span className="confirm-modal__icon" aria-hidden="true">
              <TicketPercent size={24} />
            </span>
            <div>
              <h2 id={titleId} className="confirm-modal__title">
                Codes promo enregistrés
              </h2>
              <p className="confirm-modal__description">
                Liste de tous les codes promotionnels de la boutique.
              </p>
            </div>
          </div>

          {isLoading && (
            <p className="confirm-modal__message promo-list__loading">
              <Loader2
                className="confirm-modal__spinner"
                size={16}
                aria-hidden="true"
              />
              Chargement des codes promo...
            </p>
          )}

          {(error || actionError) && (
            <p
              className="confirm-modal__message confirm-modal__message--error"
              role="alert"
            >
              {actionError ?? error}
            </p>
          )}

          {!isLoading && !error && codes.length === 0 && (
            <p className="confirm-modal__message">
              Aucun code promo enregistré pour le moment.
            </p>
          )}

          {!isLoading && !error && codes.length > 0 && (
            <ul className="promo-list">
              {codes.map((promo) => (
                <li key={promo.id} className="promo-list__item">
                  <div>
                    <strong>{promo.code}</strong> —{" "}
                    <span>{formatDiscount(promo)}</span>
                    <div className="promo-list__dates">
                      Du {formatDate(promo.startsAt)} au{" "}
                      {formatDate(promo.expiresAt)}
                    </div>
                  </div>
                  <div className="promo-list__actions">
                    <span className="promo-list__status">
                      {getPromoStatus(promo)}
                    </span>
                    {promo.isActive && (
                      <button
                        type="button"
                        className="confirm-modal__button confirm-modal__button--ghost promo-list__icon-btn"
                        onClick={() =>
                          setPendingAction({ type: "desactivate", promo })
                        }
                        disabled={isActing}
                        title="Désactiver ce code promo"
                        aria-label={`Désactiver le code promo ${promo.code}`}
                      >
                        <Ban size={16} aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      className="confirm-modal__button confirm-modal__button--ghost promo-list__icon-btn"
                      onClick={() =>
                        setPendingAction({ type: "delete", promo })
                      }
                      disabled={isActing}
                      title="Supprimer ce code promo"
                      aria-label={`Supprimer le code promo ${promo.code}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="confirm-modal__footer">
          <button
            type="button"
            className="confirm-modal__button"
            onClick={onClose}
          >
            Fermer
          </button>
        </div>
      </ModalFrame>

      {/* En dehors de la ModalFrame : sinon la validation remonterait jusqu'au formulaire de la liste et la fermerait. */}
      <ConfirmModal
        isOpen={pendingAction !== null}
        onClose={closeConfirmModal}
        onConfirm={() => void handleConfirmAction()}
        title={confirmTitle}
        description={confirmDescription}
        confirmText={confirmText}
        cancelText="Annuler"
        isDestructive={isDestructive}
        isLoading={isActing}
      />
    </>
  );
}
