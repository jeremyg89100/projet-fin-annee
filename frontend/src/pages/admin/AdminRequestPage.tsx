import { useState } from 'react';
import { getUserRequests, deleteUserRequest } from '../../api/adminApi';
import { BackLink } from '../../components/ui/BackLink';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAsyncData } from '../../hooks/useAsyncData';
import { PATHS } from '../../routes/paths';
import type { UserRequest } from '../../types/userRequest';
import '../../styles/pages/admin-requests.css';

const ITEMS_PER_PAGE = 10;

export function AdminRequestsPage() {
  const {
    data: requests,
    error,
    isLoading,
    setData,
  } = useAsyncData(getUserRequests, []);

  const [currentPage, setCurrentPage] = useState(1);
  const [requestToDelete, setRequestToDelete] = useState<UserRequest | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const totalPages = Math.max(
    1,
    Math.ceil((requests?.length ?? 0) / ITEMS_PER_PAGE),
  );

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const visibleRequests = requests?.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  ) ?? [];

  const closeDeleteModal = () => {
    if (!isDeleting) setRequestToDelete(null);
  };

  const confirmDelete = async () => {
    if (!requestToDelete) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteUserRequest(requestToDelete.id);

      setData((current) =>
        current?.filter((item) => item.id !== requestToDelete.id) ?? null,
      );

      if (visibleRequests.length === 1 && currentPage > 1) {
        setCurrentPage((page) => page - 1);
      }
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'Impossible de supprimer cette réclamation.',
      );
    } finally {
      setIsDeleting(false);
      setRequestToDelete(null);
    }
  };

  return (
    <main className="contenu-page">
      <BackLink to={PATHS.admin} label="Retour à l'administration" />

      <PageHeader
        eyebrow="Administrateur"
        title="Réclamations"
        subtitle="Consulte et gère les demandes envoyées par les utilisateurs."
      />

      <div className="contenu">
        <section className="cadre-pointille admin-requests" aria-live="polite">
          {isLoading && (
            <p className="admin-requests__etat">
              Chargement des réclamations…
            </p>
          )}

          {error && (
            <p className="admin-requests__etat admin-requests__etat--erreur" role="alert">
              {error}
            </p>
          )}

          {deleteError && (
            <p className="admin-requests__etat admin-requests__etat--erreur" role="alert">
              {deleteError}
            </p>
          )}

          {requests && requests.length === 0 && (
            <p className="admin-requests__etat">
              Aucune réclamation pour le moment.
            </p>
          )}

          {requests && requests.length > 0 && (
            <>
              <p className="admin-requests__compte">
                {requests.length} réclamation{requests.length > 1 ? 's' : ''}
                {' '}enregistrée{requests.length > 1 ? 's' : ''}
              </p>

              <ul className="admin-requests__liste">
                {visibleRequests.map((request) => (
                  <li className="carte admin-requests__carte" key={request.id}>
                    <div className="admin-requests__entete">
                      <h2>{request.subject}</h2>
                      <span>#{request.id}</span>
                    </div>

                    <p className="admin-requests__identite">
                      <strong>{request.name}</strong>
                      <a href={`mailto:${request.email}`}>
                        {request.email}
                      </a>
                    </p>

                    <p className="admin-requests__message">
                      {request.message}
                    </p>

                    <button
                      type="button"
                      className="bouton bouton--contour admin-requests__supprimer"
                      onClick={() => {
                        setDeleteError(null);
                        setRequestToDelete(request);
                      }}
                      disabled={isDeleting}
                    >
                      {isDeleting && requestToDelete?.id === request.id
                        ? 'Suppression…'
                        : 'Supprimer'}
                    </button>
                  </li>
                ))}
              </ul>

              {totalPages > 1 && (
                <nav className="admin-requests__pagination" aria-label="Pagination des réclamations">
                  <button
                    type="button"
                    className="bouton bouton--contour"
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={currentPage === 1}
                  >
                    Précédent
                  </button>

                  <span>
                    Page {currentPage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    className="bouton bouton--contour"
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Suivant
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={requestToDelete !== null}
        onClose={closeDeleteModal}
        onConfirm={() => void confirmDelete()}
        title="Supprimer cette réclamation ?"
        description={`La réclamation de ${requestToDelete?.name ?? 'cet utilisateur'}${
          requestToDelete?.subject ? ` (« ${requestToDelete.subject} »)` : ''
        } sera définitivement supprimée.`}
        confirmText="Supprimer"
        cancelText="Annuler"
        isDestructive
        isLoading={isDeleting}
      />
    </main>
  );
}
