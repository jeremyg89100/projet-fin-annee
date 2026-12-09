
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getPoll, votePoll, type Poll } from "../../api/pollsApi";
import { PATHS, pollResultsPath } from "../../routes/paths";
import { getErrorMessage } from "../../utils/errors";
import "../../styles/pages/polls.css";

export function PollVotePage() {
  const { pollId } = useParams<{ pollId: string }>();
  const navigate = useNavigate();

  const [poll, setPoll] = useState<Poll | null>(null);
  const [selectedOption, setSelectedOption] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  // Chargement initial du vote
  useEffect(() => {
    let ignore = false;

    const fetchPoll = async () => {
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

          if (data.hasVoted) {
            setSelectedOption(data.myOptionId ?? "");
          }

          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            getErrorMessage(err, "Impossible de charger ce vote.")
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    const timeout = window.setTimeout(() => {
      void fetchPoll();
    }, 0);

    return () => {
      ignore = true;
      window.clearTimeout(timeout);
    };
  }, [pollId]);

  // Actualisation de l'heure
  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(Date.now());
    };

    const timeout = window.setTimeout(updateTime, 0);
    const interval = window.setInterval(updateTime, 30000);

    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, []);

  // Actualisation manuelle du vote
  const loadPoll = useCallback(async () => {
    if (!pollId) {
      setError("Identifiant du vote manquant.");
      return;
    }

    try {
      const data = await getPoll(pollId);
      setPoll(data);

      if (data.hasVoted) {
        setSelectedOption(data.myOptionId ?? "");
      }

      setError(null);
    } catch (err) {
      setError(
        getErrorMessage(err, "Impossible de charger ce vote.")
      );
    }
  }, [pollId]);

  // Vérification de la clôture
  const isClosed = Boolean(
    poll &&
      (
        poll.status === "CLOSED" ||
        (
          poll.closesAt &&
          currentTime !== null &&
          new Date(poll.closesAt).getTime() <= currentTime
        )
      )
  );

  // Envoi du vote
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!pollId || !selectedOption || !poll || submitting) {
      return;
    }

    if (isClosed || poll.hasVoted) {
      setError("Ce vote n'est plus disponible.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await votePoll(pollId, selectedOption);

      navigate(pollResultsPath(pollId), {
        state: {
          success: "Ton vote a bien été enregistré !",
        },
      });
    } catch (err) {
      const message = getErrorMessage(
        err,
        "Impossible d'enregistrer ton vote."
      );

      setError(message);

      // Le serveur peut avoir clôturé le vote
      // ou enregistré un vote entre-temps.
      await loadPoll();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <h1 className="polls__titre">
          {poll?.title ?? "Vote communautaire"}
        </h1>
      </div>

      <div className="contenu polls">
        {loading ? (
          <p className="polls__loading" role="status">
            Chargement du vote...
          </p>
        ) : error && !poll ? (
          <div className="polls__error" role="alert">
            {error}
          </div>
        ) : poll ? (
          <form className="polls__form" onSubmit={handleSubmit}>
            <div className="polls__description">
              {poll.description || "Aucune description."}
            </div>

            <fieldset className="polls__fieldset">
              <legend className="sr-only">
                Choisis une option
              </legend>

              <div className="polls__options">
                {poll.options.map((option) => (
                  <label
                    className={`polls__option ${
                      selectedOption === option.id
                        ? "polls__option--selected"
                        : ""
                    }`}
                    key={option.id}
                  >
                    <span className="polls__option-label">
                      {option.label}
                    </span>

                    <input
                      type="radio"
                      name="poll-option"
                      value={option.id}
                      checked={selectedOption === option.id}
                      onChange={() => setSelectedOption(option.id)}
                      disabled={
                        submitting ||
                        isClosed ||
                        Boolean(poll.hasVoted)
                      }
                    />
                  </label>
                ))}
              </div>
            </fieldset>

            {isClosed && (
              <p className="polls__error" role="status">
                Ce vote est clôturé.
              </p>
            )}

            {poll.hasVoted && (
              <p className="polls__success" role="status">
                Tu as déjà participé à ce vote.
              </p>
            )}

            {error && (
              <p className="polls__error" role="alert">
                {error}
              </p>
            )}

            <div className="polls__actions">
              {poll.hasVoted || isClosed ? (
                <Link
                  to={pollResultsPath(poll.id)}
                  className="bouton bouton--plein"
                >
                  Voir les résultats
                </Link>
              ) : (
                <button
                  type="submit"
                  className="bouton bouton--plein"
                  disabled={!selectedOption || submitting}
                >
                  {submitting ? "Envoi..." : "Voter"}
                </button>
              )}

              <button
                type="button"
                className="bouton bouton--plein"
                onClick={() => navigate(PATHS.polls)}
                disabled={submitting}
              >
                Annuler
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </main>
  );
}
