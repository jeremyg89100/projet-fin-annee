import { type FormEvent, useId, useState } from "react";
import { Loader2, TicketPercent, Trash2 } from "lucide-react";
import { deletePromoCode, getPromoCodes } from "../../api/adminApi";
import { ConfirmModal } from "../../components/ui/ConfirmModal";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { useAsyncData } from "../../hooks/useAsyncData";
import type { PromoCode } from "../../types/promoCode";
import { getErrorMessage } from "../../utils/errors";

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
  if (start > now) return "À venir";
  return promo.isActive ? "Actif" : "Inactif";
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
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [promoToDelete, setPromoToDelete] = useState<PromoCode | null>(null);
  const codes = promoCodes ?? [];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onClose();
  };

  const askDelete = (promo: PromoCode) => {
    if (deletingId) return;
    setDeleteError(null);
    setPromoToDelete(promo);
  };

  const closeDeleteModal = () => {
    if (deletingId) return;
    setPromoToDelete(null);
  };

  const handleDelete = async () => {
    if (!promoToDelete || deletingId) return;
    const promo = promoToDelete;

    setDeleteError(null);
    setDeletingId(promo.id);
    try {
      await deletePromoCode(promo.id);
      setPromoCodes((current) =>
        current ? current.filter((item) => item.id !== promo.id) : current,
      );
      setPromoToDelete(null);
    } catch (err) {
      setDeleteError(
        getErrorMessage(err, "Impossible de supprimer ce code promo."),
      );
      setPromoToDelete(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <ModalFrame
        onClose={onClose}
        onSubmit={handleSubmit}
        // Bloqué pendant la confirmation : Échap ou un clic ne doivent fermer que la modale du dessus.
        isBusy={isLoading || deletingId !== null || promoToDelete !== null}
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
            <p
              className="confirm-modal__message"
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <Loader2
                className="confirm-modal__spinner"
                size={16}
                aria-hidden="true"
              />
              Chargement des codes promo...
            </p>
          )}

          {(error || deleteError) && (
            <p
              className="confirm-modal__message confirm-modal__message--error"
              role="alert"
            >
              {deleteError ?? error}
            </p>
          )}

          {!isLoading && !error && codes.length === 0 && (
            <p className="confirm-modal__message">
              Aucun code promo enregistré pour le moment.
            </p>
          )}

          {!isLoading && !error && codes.length > 0 && (
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: 0,
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
                maxHeight: "55vh",
                overflowY: "auto",
              }}
            >
              {codes.map((promo) => (
                <li
                  key={promo.id}
                  style={{
                    padding: "0.75rem 1rem",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: "6px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "1rem",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <strong>{promo.code}</strong> —{" "}
                    <span>{formatDiscount(promo)}</span>
                    <div style={{ fontSize: "0.85rem", opacity: 0.8 }}>
                      Du {formatDate(promo.startsAt)} au{" "}
                      {formatDate(promo.expiresAt)}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>
                      {getPromoStatus(promo)}
                    </span>
                    <button
                      type="button"
                      className="confirm-modal__button confirm-modal__button--ghost"
                      onClick={() => askDelete(promo)}
                      disabled={deletingId !== null}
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
        isOpen={promoToDelete !== null}
        onClose={closeDeleteModal}
        onConfirm={() => void handleDelete()}
        title="Supprimer ce code promo ?"
        description={
          promoToDelete
            ? `Le code « ${promoToDelete.code} » sera supprimé définitivement. Cette action est irréversible.`
            : ""
        }
        confirmText="Supprimer"
        isDestructive
        isLoading={deletingId !== null}
      />
    </>
  );
}