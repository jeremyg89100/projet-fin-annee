
import { useEffect,useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { createPoll } from "../../api/pollsApi";
import { PATHS } from "../../routes/paths";
import { getErrorMessage } from "../../utils/errors";
import "../../styles/pages/polls.css";

export function CreatePollPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [options, setOptions] = useState(["", "", ""]);
  const [closesAt, setClosesAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [minimumDate, setMinimumDate] = useState("");

  const updateOption = (index: number, value: string) => {
    setOptions((previous) =>
      previous.map((option, i) =>
        i === index ? value : option
      )
    );
  };

  const addOption = () => {
    setOptions((previous) => [...previous, ""]);
  };

  const removeOption = (index: number) => {
    setOptions((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const cleanTitle = title.trim();
    const cleanOptions = options
      .map((option) => option.trim())
      .filter(Boolean);

    if (!cleanTitle) {
      setError("Le titre est obligatoire.");
      return;
    }

    if (cleanOptions.length < 2) {
      setError("Un vote doit contenir au moins deux options.");
      return;
    }

    if (new Set(cleanOptions.map((option) => option.toLowerCase())).size !== cleanOptions.length) {
      setError("Les options doivent être différentes.");
      return;
    }

    if (closesAt && new Date(closesAt).getTime() <= Date.now()) {
      setError("La date de clôture doit être dans le futur.");
      return;
    }

    setLoading(true);

    try {
      await createPoll({
        title: cleanTitle,
        description: description.trim(),
        options: cleanOptions,
        closesAt: closesAt
          ? new Date(closesAt).toISOString()
          : null,
      });

      navigate(PATHS.polls, {
        state: { success: "Le vote a été créé avec succès." },
      });
    } catch (err) {
      setError(
        getErrorMessage(err, "Impossible de créer le vote.")
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const updateMinimumDate = () => {
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());

        setMinimumDate(now.toISOString().slice(0, 16));
    };

    const timeout = window.setTimeout(updateMinimumDate, 0);

    return () => window.clearTimeout(timeout);
    }, []);

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <h1 className="polls__titre">Créer un vote</h1>
      </div>

      <div className="contenu polls">
        <form className="polls__form" onSubmit={handleSubmit}>
          <div className="champ">
            <label htmlFor="poll-title" className="sr-only">
              Titre du vote
            </label>
            <input
              id="poll-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Titre"
              maxLength={150}
              required
            />
          </div>

          <div className="champ">
            <label htmlFor="poll-description" className="sr-only">
              Description
            </label>
            <textarea
              id="poll-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Description..."
              rows={5}
            />
          </div>

          <fieldset className="polls__fieldset">
            <legend className="sr-only">Options du vote</legend>

            <div className="polls__options">
              {options.map((option, index) => (
                <div className="polls__option-input" key={index}>
                  <label
                    htmlFor={`poll-option-${index}`}
                    className="sr-only"
                  >
                    Option {index + 1}
                  </label>

                  <input
                    id={`poll-option-${index}`}
                    value={option}
                    onChange={(event) =>
                      updateOption(index, event.target.value)
                    }
                    placeholder={`Option ${index + 1}`}
                    required
                    maxLength={120}
                  />

                  {options.length > 2 && (
                    <button
                      type="button"
                      className="polls__remove-option"
                      onClick={() => removeOption(index)}
                      aria-label={`Supprimer l'option ${index + 1}`}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </fieldset>

          <button
            type="button"
            className="polls__add-option"
            onClick={addOption}
          >
            Ajouter des options...
          </button>

          <div className="champ polls__date-field">
            <label htmlFor="poll-closing" className="sr-only">
              Date de fin
            </label>
            <input
              id="poll-closing"
              type="datetime-local"
              value={closesAt}
              onChange={(event) => setClosesAt(event.target.value)}
              min={minimumDate}
              aria-label="Date de fin facultative"
            />
          </div>

          {error && (
            <p className="polls__error" role="alert">
              {error}
            </p>
          )}

          <div className="polls__actions">
            <button
              type="submit"
              className="bouton bouton--plein"
              disabled={loading}
            >
              {loading ? "Création..." : "Créer le vote"}
            </button>

            <button
              type="button"
              className="bouton bouton--plein"
              onClick={() => navigate(PATHS.polls)}
              disabled={loading}
            >
              Annuler
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
