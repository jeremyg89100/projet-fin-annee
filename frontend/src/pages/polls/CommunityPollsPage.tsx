
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getPolls, type Poll } from "../../api/pollsApi";
import { pollPath } from "../../routes/paths";
import { getErrorMessage } from "../../utils/errors";
import "../../styles/pages/polls.css";

export function CommunityPollsPage() {
  const location = useLocation();

  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  const successMessage = (
    location.state as { success?: string } | null
  )?.success;

  const loadPolls = useCallback(async () => {
    try {
      setError(null);
      const data = await getPolls();
      setPolls(data);
    } catch (err) {
      setError(
        getErrorMessage(err, "Impossible de charger les votes.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    const fetchPolls = async () => {
        try {
        const data = await getPolls();

        if (!ignore) {
            setPolls(data);
            setError(null);
        }
        } catch (err) {
        if (!ignore) {
            setError(
            getErrorMessage(err, "Impossible de charger les votes.")
            );
        }
        } finally {
        if (!ignore) {
            setLoading(false);
        }
        }
    };

    void fetchPolls();

    return () => {
        ignore = true;
    };
    }, []);

    useEffect(() => {
        const updateTime = () => {
            setCurrentTime(Date.now());
        };

        const timeout = window.setTimeout(updateTime, 0);
        const interval = window.setInterval(updateTime, 30_000);

        return () => {
            window.clearTimeout(timeout);
            window.clearInterval(interval);
        };
        }, []);

  const getStatus = (poll: Poll) => {
  const closed =
    poll.status === "closed" ||
    (!!poll.closesAt &&
      currentTime !== null &&
      new Date(poll.closesAt).getTime() <= currentTime);

  if (closed) return "Clos";
  return poll.userVote ? "Voté" : "À voter";
};

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <h1 className="polls__titre">Votes communautaires</h1>
      </div>

      <div className="contenu polls">
        {successMessage && (
          <p className="polls__success" role="status">
            ✓ {successMessage}
          </p>
        )}

        <div className="polls__list-header">
          <p>Les décisions de la colonie se prennent ensemble.</p>

          <button
            type="button"
            className="bouton bouton--contour"
            onClick={() => void loadPolls()}
            disabled={loading}
          >
            Actualiser
          </button>
        </div>

        {error && (
          <p className="polls__error" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <p className="polls__loading" role="status">
            Chargement des votes...
          </p>
        ) : polls.length === 0 ? (
          <div className="polls__empty">
            Aucun vote communautaire disponible.
          </div>
        ) : (
          <div className="polls__list">
            {polls.map((poll) => {
              const status = getStatus(poll);

              return (
                <article className="panneau carte polls__card" key={poll.id}>
                  <div className="polls__card-header">
                    <span
                      className={`polls__badge ${
                        status === "Clos"
                          ? "polls__badge--closed"
                          : status === "Voté"
                            ? "polls__badge--voted"
                            : "polls__badge--active"
                      }`}
                    >
                      {status}
                    </span>

                    <span className="polls__participants">
                      {poll.participantsCount} participant(s)
                    </span>
                  </div>

                  <h2 className="titre-carte">{poll.title}</h2>

                  {poll.description && (
                    <p>{poll.description}</p>
                  )}

                  {poll.closesAt && (
                    <p className="polls__date-label">
                      Clôture :{" "}
                      {new Date(poll.closesAt).toLocaleString("fr-FR")}
                    </p>
                  )}

                  <Link
                    to={pollPath(poll.id)}
                    className="bouton bouton--plein bouton--large"
                  >
                    {status === "À voter"
                      ? "Participer au vote"
                      : "Consulter le vote"}
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
