
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getPoll, type Poll } from "../../api/pollsApi";
import { PATHS } from "../../routes/paths";
import { getErrorMessage } from "../../utils/errors";
import "../../styles/pages/polls.css";

export function PollResultsPage() {
  const { pollId } = useParams<{ pollId: string }>();
  const location = useLocation();

  const successMessage = (
    location.state as { success?: string } | null
  )?.success;

  const [poll, setPoll] = useState<Poll | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  // Chargement initial et actualisation automatique
  useEffect(() => {
    let ignore = false;

    const fetchPoll = async (silent = false) => {
      if (!pollId) {
        if (!ignore) {
          setError("Identifiant du vote manquant.");
          setLoading(false);
        }
        return;
      }

      try {
        const data = await getPoll(pollId);

        if (!ignore) {
          setPoll(data);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            getErrorMessage(err, "Impossible de charger les résultats.")
          );
        }
      } finally {
        if (!ignore && !silent) {
          setLoading(false);
        }
      }
    };

    // Le chargement commence après le montage
    const timeout = window.setTimeout(() => {
      void fetchPoll();
    }, 0);

    const interval = window.setInterval(() => {
      void fetchPoll(true);
    }, 15000);

    return () => {
      ignore = true;
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [pollId]);

  // Horloge actualisée chaque minute
  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(Date.now());
    };

    const timeout = window.setTimeout(updateTime, 0);
    const interval = window.setInterval(updateTime, 60000);

    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, []);

  // Actualisation manuelle
  const loadPoll = useCallback(async () => {
    if (!pollId) {
      setError("Identifiant du vote manquant.");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getPoll(pollId);
      setPoll(data);
    } catch (err) {
      setError(
        getErrorMessage(err, "Impossible de charger les résultats.")
      );
    } finally {
      setLoading(false);
    }
  }, [pollId]);

  const isClosed = Boolean(
    poll &&
      (
        poll.status === "closed" ||
        (
          poll.closesAt &&
          currentTime !== null &&
          new Date(poll.closesAt).getTime() <= currentTime
        )
      )
  );

  const canSeeResults = Boolean(
    poll && (poll.userVote || isClosed || poll.resultsVisible)
  );

  // Calcul du compte à rebours
  const getRemaining = () => {
    if (!poll?.closesAt) {
      return "Sans date de clôture";
    }

    if (poll.status === "closed" || isClosed) {
      return "Vote clôturé";
    }

    if (currentTime === null) {
      return "Calcul du temps restant...";
    }

    const difference =
      new Date(poll.closesAt).getTime() - currentTime;

    if (difference <= 0) {
      return "Vote clôturé";
    }

    const days = Math.floor(difference / 86400000);
    const hours = Math.floor((difference % 86400000) / 3600000);
    const minutes = Math.floor((difference % 3600000) / 60000);

    return days > 0
      ? `${days} j ${hours} h restantes`
      : `${hours} h ${minutes} min restantes`;
  };

  const totalVotes =
    poll?.options.reduce(
      (total, option) => total + option.votes,
      0
    ) ?? 0;

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <h1 className="polls__titre">
          {poll?.title ?? "Résultats du vote"}
        </h1>
      </div>

      <div className="contenu polls">
        {loading ? (
          <p className="polls__loading" role="status">
            Chargement des résultats...
          </p>
        ) : error && !poll ? (
          <p className="polls__error" role="alert">
            {error}
          </p>
        ) : poll ? (
          <section className="polls__form">
            <div className="polls__description">
              {poll.description || "Aucune description."}
            </div>

            <div className="polls__countdown">
              {getRemaining()}
            </div>

            {successMessage && (
              <p className="polls__success" role="status">
                ✓ {successMessage}
              </p>
            )}

            {!canSeeResults ? (
              <p className="polls__loading">
                Les résultats seront visibles après ton vote
                ou à la clôture du scrutin.
              </p>
            ) : (
              <>
                <div className="polls__results">
                  {poll.options.map((option) => {
                    const percentage =
                      totalVotes > 0
                        ? (option.votes / totalVotes) * 100
                        : 0;

                    return (
                      <div
                        className="polls__result"
                        key={option.id}
                      >
                        <div className="polls__result-header">
                          <strong>{option.label}</strong>
                          <span>{percentage.toFixed(0)}%</span>
                        </div>

                        <div
                          className="polls__bar"
                          role="progressbar"
                          aria-label={`Résultat pour ${option.label}`}
                          aria-valuenow={Math.round(percentage)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="polls__bar-fill"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>

                        <small>
                          {option.votes} vote(s)
                        </small>
                      </div>
                    );
                  })}
                </div>

                <p className="polls__participants">
                  {totalVotes} vote(s) exprimé(s) ·{" "}
                  {poll.participantsCount} participant(s)
                </p>
              </>
            )}

            {error && (
              <p className="polls__error" role="alert">
                {error}
              </p>
            )}

            <div className="polls__actions">
              <button
                type="button"
                className="bouton bouton--contour"
                onClick={() => void loadPoll()}
                disabled={loading}
              >
                Actualiser
              </button>

              <Link
                to={PATHS.polls}
                className="bouton bouton--plein"
              >
                Retour
              </Link>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
