
import { Link } from 'react-router-dom';
import { getErrorLogs } from '../../api/adminApi';
import { BackLink } from '../../components/ui/BackLink';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAsyncData } from '../../hooks/useAsyncData';
import { PATHS, adminLogPath } from '../../routes/paths';
import type { LogEntry } from '../../types/log';
import '../../styles/pages/admin-logs.css';

function formatLogDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date);
}

function LogCard({ log }: { log: LogEntry }) {
  return (
    <li className="carte admin-logs__carte">
      <Link
        to={adminLogPath(log.id)}
        className="admin-logs__lien"
      >
        <div className="admin-logs__entete">
          {log.level && (
            <span className="admin-logs__niveau">{log.level}</span>
          )}

          {log.status && (
            <span className="admin-logs__statut">{log.status}</span>
          )}

          {log.date && (
            <time className="admin-logs__date" dateTime={log.date}>
              {formatLogDate(log.date)}
            </time>
          )}
        </div>

        {(log.method || log.url) && (
          <p className="admin-logs__route">
            {log.method && <strong>{log.method}</strong>} {log.url}
          </p>
        )}

        <p className="admin-logs__message">{log.message}</p>

        <span className="admin-logs__action">
          Voir les détails →
        </span>
      </Link>
    </li>
  );
}

export function AdminLogsPage() {
  const { data: logs, error, isLoading } = useAsyncData(getErrorLogs, []);

  return (
    <main className="contenu-page">
      <BackLink to={PATHS.admin} label="Retour à l'administration" />

      <PageHeader
        eyebrow="Administrateur"
        title="Logger"
        subtitle="Journal des erreurs du serveur."
      />

      <div className="contenu">
        <section className="cadre-pointille admin-logs" aria-live="polite">
          {isLoading && (
            <p className="admin-logs__etat">Chargement des logs…</p>
          )}

          {error && (
            <p
              className="admin-logs__etat admin-logs__etat--erreur"
              role="alert"
            >
              {error}
            </p>
          )}

          {logs && logs.length === 0 && (
            <p className="admin-logs__etat">
              Aucun log disponible.
            </p>
          )}

          {logs && logs.length > 0 && (
            <>
              <p className="admin-logs__compte">
                {logs.length} erreur{logs.length > 1 ? 's' : ''} enregistrée
                {logs.length > 1 ? 's' : ''}
              </p>

              <ul className="admin-logs__liste">
                {logs.map((log) => (
                  <LogCard key={log.id} log={log} />
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
