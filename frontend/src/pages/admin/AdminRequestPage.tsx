
import { useState } from 'react';
import { getUserRequests, deleteUserRequest } from '../../api/adminApi';
import { BackLink } from '../../components/ui/BackLink';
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
  const [deletingId, setDeletingId] = useState<number | null>(null);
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

  const handleDelete = async (request: UserRequest) => {
    const confirmed = window.confirm(
      `Supprimer définitivement la réclamation de ${request.name} ?`,
    );

    if (!confirmed) return;

    setDeletingId(request.id);
    setDeleteError(null);

    try {
      await deleteUserRequest(request.id);

      setData((current) =>
        current?.filter((item) => item.id !== request.id) ?? null,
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
      setDeletingId(null);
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
                      onClick={() => void handleDelete(request)}
                      disabled={deletingId !== null}
                    >
                      {deletingId === request.id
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
    </main>
  );
}
