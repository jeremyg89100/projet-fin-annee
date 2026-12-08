
import { useParams } from 'react-router-dom';
import { getErrorLogs } from '../../api/adminApi';
import { BackLink } from '../../components/ui/BackLink';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAsyncData } from '../../hooks/useAsyncData';
import { PATHS } from '../../routes/paths';
import '../../styles/pages/admin-log-detail.css';

function formatLogDate(value: string | null): string {
  if (!value) return 'Date inconnue';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'medium',
  }).format(date);
}

export function AdminLogDetailPage() {
  const { logId } = useParams<{ logId: string }>();

  const {
    data: logs,
    error,
    isLoading,
  } = useAsyncData(getErrorLogs, []);

  const log = logs?.find((entry) => entry.id === logId);

  return (
    <main className="contenu-page">
      <BackLink
        to={PATHS.adminLogs}
        label="Retour aux logs"
      />

      <PageHeader
        eyebrow="Administrateur"
        title="Détail du log"
        subtitle="Informations détaillées sur cette erreur du serveur."
      />

      <div className="contenu">
        <section className="cadre-pointille admin-log-detail" aria-live="polite">
          {isLoading && (
            <p className="admin-log-detail__etat">
              Chargement du log…
            </p>
          )}

          {error && (
            <p
              className="admin-log-detail__etat admin-log-detail__etat--erreur"
              role="alert"
            >
              {error}
            </p>
          )}

          {!isLoading && !error && !log && (
            <p className="admin-log-detail__etat">
              Aucun log ne correspond à cet identifiant.
            </p>
          )}

          {log && (
            <>
              <div className="admin-log-detail__entete">
                <div>
                  <span className="admin-log-detail__label">
                    Identifiant
                  </span>
                  <p>{log.id}</p>
                </div>

                {log.level && (
                  <div>
                    <span className="admin-log-detail__label">
                      Niveau
                    </span>
                    <p>{log.level}</p>
                  </div>
                )}

                {log.status !== null && (
                  <div>
                    <span className="admin-log-detail__label">
                      Statut HTTP
                    </span>
                    <p>{log.status}</p>
                  </div>
                )}
              </div>

              <div className="admin-log-detail__bloc">
                <h2>Message d'erreur</h2>
                <p>{log.message}</p>
              </div>

              <div className="admin-log-detail__bloc">
                <h2>Date</h2>
                <p>{formatLogDate(log.date)}</p>
              </div>

              <div className="admin-log-detail__bloc">
                <h2>Requête HTTP</h2>
                <p>
                  {log.method || 'Méthode inconnue'}{' '}
                  {log.url || 'URL inconnue'}
                </p>
              </div>

              <div className="admin-log-detail__bloc">
                <h2>Données brutes (JSON)</h2>
                <pre className="admin-log-detail__json">
                  {JSON.stringify(log.raw, null, 2) ?? 'Aucune donnée disponible'}
                </pre>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
