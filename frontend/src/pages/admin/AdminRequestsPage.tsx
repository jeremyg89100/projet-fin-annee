import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { deleteUserRequest, getUserRequests } from '../../api/userRequestApi';
import { BackLink } from '../../components/ui/BackLink';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { useAsyncData } from '../../hooks/useAsyncData';
import { PATHS } from '../../routes/paths';
import type { UserRequest } from '../../types/userRequest';
import { getErrorMessage } from '../../utils/errors';
import '../../styles/pages/admin-requests.css';

const REQUESTS_PER_PAGE = 10;

function formatRequestDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function RequestCard({ request, onDelete }: { request: UserRequest; onDelete: () => void }) {
  return (
    <li className="carte admin-demandes__carte">
      <div className="admin-demandes__entete">
        <div className="admin-demandes__auteur">
          <p className="admin-demandes__nom">{request.name || 'Anonyme'}</p>
          <a className="admin-demandes__email" href={`mailto:${request.email}`}>
            {request.email}
          </a>
        </div>
        <button
          type="button"
          className="admin-demandes__supprimer"
          onClick={onDelete}
          aria-label={`Supprimer la demande de ${request.name || request.email}`}
        >
          <Trash2 size={18} aria-hidden="true" />
          <span>Supprimer</span>
        </button>
      </div>

      <p className="admin-demandes__sujet">{request.subject || 'Sans sujet'}</p>
      <p className="admin-demandes__message">{request.message}</p>

      {request.createdAt && (
        <time className="admin-demandes__date" dateTime={request.createdAt}>
          {formatRequestDate(request.createdAt)}
        </time>
      )}
    </li>
  );
}

export function AdminRequestsPage() {
  const { data: requests, error, isLoading, setData: setRequests } = useAsyncData(getUserRequests, []);
  const [currentPage, setCurrentPage] = useState(1);
  const [toDelete, setToDelete] = useState<UserRequest | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const allRequests = requests ?? [];
  const totalPages = Math.max(1, Math.ceil(allRequests.length / REQUESTS_PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const pageRequests = allRequests.slice((page - 1) * REQUESTS_PER_PAGE, page * REQUESTS_PER_PAGE);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteUserRequest(String(toDelete.id));
      setRequests((current) => current?.filter((request) => request.id !== toDelete.id) ?? null);
      setToDelete(null);
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError, 'La suppression a échoué, réessaie.'));
      setToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main className="contenu-page">
      <BackLink to={PATHS.admin} label="Retour à l'administration" />
      <PageHeader eyebrow="Administrateur" title="Réclamations" subtitle="Demandes envoyées depuis la page Contact." />

      <div className="contenu">
        <section className="cadre-pointille admin-demandes" aria-live="polite">
          {isLoading && <p className="admin-demandes__etat">Chargement des demandes…</p>}

          {error && (
            <p className="admin-demandes__etat admin-demandes__etat--erreur" role="alert">
              {error}
            </p>
          )}

          {actionError && (
            <p className="admin-demandes__etat admin-demandes__etat--erreur" role="alert">
              {actionError}
            </p>
          )}

          {requests && allRequests.length === 0 && <p className="admin-demandes__etat">Aucune demande pour le moment.</p>}

          {allRequests.length > 0 && (
            <>
              <p className="admin-demandes__compte">
                {allRequests.length} demande{allRequests.length > 1 ? 's' : ''} · page {page} sur {totalPages}
              </p>
              <ul className="admin-demandes__liste">
                {pageRequests.map((request) => (
                  <RequestCard key={request.id} request={request} onDelete={() => setToDelete(request)} />
                ))}
              </ul>
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={setCurrentPage} />
            </>
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={() => void confirmDelete()}
        title="Supprimer cette demande ?"
        description={`La demande de ${toDelete?.name || toDelete?.email || 'cet utilisateur'} sera définitivement supprimée.`}
        confirmText="Supprimer"
        isDestructive
        isLoading={isDeleting}
      />
    </main>
  );
}
