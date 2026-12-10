import { useEffect, useMemo, useState, type SubmitEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  createCalendarEvent,
  createShiftNote,
  deleteCalendarEvent,
  deleteShiftNote,
  getCalendarRange,
  getShiftNotes,
  type CalendarCategory,
  type CalendarEventItem,
  type ShiftNoteItem,
  type ShiftPeriod,
} from "../api/calendarApi";
import { PageHeader } from "../components/ui/PageHeader";
import { useAsyncData } from "../hooks/useAsyncData";
import { useCurrentUser } from "../hooks/useCurrentUser";
import {
  MONTH_NAMES,
  WEEKDAY_NAMES,
  WEEKDAY_SHORT_NAMES,
  formatPeriodTitle,
  getCalendarDateRange,
  getDayDensityColor,
  getMonthGrid,
  getTodayLocal,
  getWeekGrid,
  mondayBasedWeekday,
  shiftReferenceDate,
  toDateKey,
  type CalendarViewMode,
} from "../utils/calendar";
import { getErrorMessage } from "../utils/errors";
import "../styles/pages/calendar.css";

const CATEGORY_LABELS: Record<CalendarCategory, string> = {
  SUPPLY: "Approvisionnement",
  MAINTENANCE: "Maintenance",
  CURFEW: "Couvre-feu",
  OTHER: "Autre",
};

export function CalendarPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { hasRole } = useCurrentUser();
  const isAdmin = hasRole(["ADMIN"]);

  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const [referenceDate, setReferenceDate] = useState<Date>(() =>
    getTodayLocal(),
  );
  const [selectedDay, setSelectedDay] = useState<Date>(() => getTodayLocal());
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [showEventForm, setShowEventForm] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [eventType, setEventType] = useState<CalendarCategory>("OTHER");
  const [eventDescription, setEventDescription] = useState("");

  const [showNoteForm, setShowNoteForm] = useState(false);
  const [notePeriod, setNotePeriod] = useState<ShiftPeriod>("MORNING");
  const [noteContent, setNoteContent] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const range = useMemo(
    () => getCalendarDateRange(referenceDate, viewMode),
    [referenceDate, viewMode],
  );

  useEffect(() => {
    if (
      searchParams.get("start") === range.start &&
      searchParams.get("end") === range.end
    ) {
      return;
    }
    setSearchParams({ start: range.start, end: range.end }, { replace: true });
  }, [range.start, range.end, searchParams, setSearchParams]);

  const {
    data,
    error: loadError,
    isLoading,
  } = useAsyncData(async () => {
    const calendar = await getCalendarRange(range.start, range.end);

    if (!isAdmin) {
      return { ...calendar, shiftNotes: [] };
    }

    const notes = await getShiftNotes(range.start, range.end);

    return { ...calendar, shiftNotes: notes.shiftNotes };
  }, [range.start, range.end, reloadKey, isAdmin]);

  const eventsByDay = useMemo(() => {
    const grouped: Record<string, CalendarEventItem[]> = {};
    for (const event of data?.calendarEvents ?? []) {
      grouped[event.date] = [...(grouped[event.date] ?? []), event];
    }
    return grouped;
  }, [data]);

  const notesByDay = useMemo(() => {
    const grouped: Record<string, ShiftNoteItem[]> = {};
    for (const note of data?.shiftNotes ?? []) {
      grouped[note.date] = [...(grouped[note.date] ?? []), note];
    }
    return grouped;
  }, [data]);

  const displayedDays = useMemo(() => {
    if (viewMode === "week") {
      return getWeekGrid(referenceDate);
    }
    return getMonthGrid(referenceDate.getFullYear(), referenceDate.getMonth());
  }, [referenceDate, viewMode]);

  const todayKey = toDateKey(getTodayLocal());
  const selectedKey = toDateKey(selectedDay);
  const selectedEvents = eventsByDay[selectedKey] ?? [];
  const selectedNotes = notesByDay[selectedKey] ?? [];
  const morningNotes = selectedNotes.filter(
    (note) => note.shiftPeriod === "MORNING",
  );
  const eveningNotes = selectedNotes.filter(
    (note) => note.shiftPeriod === "EVENING",
  );

  const handleNavigate = (delta: number) => {
    const nextReference = shiftReferenceDate(referenceDate, viewMode, delta);
    setReferenceDate(nextReference);
    setSelectedDay(nextReference);
  };

  const handleViewChange = (nextView: CalendarViewMode) => {
    if (nextView === viewMode) return;
    setViewMode(nextView);
    setReferenceDate(selectedDay);
  };

  const handleGoToday = () => {
    const today = getTodayLocal();
    setReferenceDate(today);
    setSelectedDay(today);
  };

  const handleSelectDay = (day: Date) => {
    setSelectedDay(day);
    setMobileShowDetail(true);
    setFormError(null);
    setFormMessage(null);

    // Si l'utilisateur clique un jour grisé d'un autre mois, on bascule sur ce mois pour charger ses données
    if (viewMode === "month" && day.getMonth() !== referenceDate.getMonth()) {
      setReferenceDate(new Date(day.getFullYear(), day.getMonth(), 1));
    }
  };

  const handleCreateEvent = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFormMessage(null);

    const trimmedTitle = eventTitle.trim();
    if (trimmedTitle.length < 2) {
      setFormError(
        "Le titre de l'évènement doit contenir au moins 2 caractères.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await createCalendarEvent({
        date: selectedKey,
        type: eventType,
        title: trimmedTitle,
        description: eventDescription.trim() || undefined,
      });
      setEventTitle("");
      setEventDescription("");
      setEventType("OTHER");
      setShowEventForm(false);
      setFormMessage("Évènement ajouté au calendrier !");
      setReloadKey((key) => key + 1);
    } catch (submitError) {
      setFormError(
        getErrorMessage(submitError, "Impossible d'ajouter l'évènement."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateNote = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFormMessage(null);

    const trimmedContent = noteContent.trim();
    if (!trimmedContent) {
      setFormError("Le contenu de la note ne peut pas être vide.");
      return;
    }

    setIsSubmitting(true);
    try {
      await createShiftNote({
        date: selectedKey,
        shiftPeriod: notePeriod,
        content: trimmedContent,
      });
      setNoteContent("");
      setShowNoteForm(false);
      setFormMessage("Note enregistrée pour ce quart !");
      setReloadKey((key) => key + 1);
    } catch (submitError) {
      setFormError(
        getErrorMessage(submitError, "Impossible d'enregistrer la note."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    setIsSubmitting(true);
    setFormError(null);
    setFormMessage(null);
    try {
      await deleteCalendarEvent(eventId);
      setFormMessage("Évènement supprimé.");
      setReloadKey((key) => key + 1);
    } catch (deleteError) {
      setFormError(
        getErrorMessage(deleteError, "Impossible de supprimer l'évènement."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    setIsSubmitting(true);
    setFormError(null);
    setFormMessage(null);
    try {
      await deleteShiftNote(noteId);
      setFormMessage("Note de quart supprimée.");
      setReloadKey((key) => key + 1);
    } catch (deleteError) {
      setFormError(
        getErrorMessage(deleteError, "Impossible de supprimer la note."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const periodTitle = formatPeriodTitle(referenceDate, viewMode);

  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Journal de bord" title="Agenda" />

      <div
        className={`contenu calendrier ${
          mobileShowDetail ? "calendrier--mobile-detail" : ""
        }`}
      >
        <section className="calendrier__mois" aria-label={periodTitle}>
          <div className="calendrier__barre-vue">
            <div
              className="calendrier__toggle"
              role="group"
              aria-label="Format d'affichage"
            >
              <button
                type="button"
                className={`calendrier__toggle-btn ${
                  viewMode === "month" ? "calendrier__toggle-btn--actif" : ""
                }`}
                aria-pressed={viewMode === "month"}
                onClick={() => handleViewChange("month")}
              >
                Mois
              </button>
              <button
                type="button"
                className={`calendrier__toggle-btn ${
                  viewMode === "week" ? "calendrier__toggle-btn--actif" : ""
                }`}
                aria-pressed={viewMode === "week"}
                onClick={() => handleViewChange("week")}
              >
                Semaine
              </button>
            </div>

            <button
              type="button"
              className="calendrier__aujourd-hui"
              onClick={handleGoToday}
            >
              Aujourd'hui
            </button>
          </div>

          <div className="calendrier__navigation">
            <button
              type="button"
              className="calendrier__fleche"
              aria-label={
                viewMode === "month" ? "Mois précédent" : "Semaine précédente"
              }
              onClick={() => handleNavigate(-1)}
            >
              ‹
            </button>
            <h2 className="calendrier__titre-mois">{periodTitle}</h2>
            <button
              type="button"
              className="calendrier__fleche"
              aria-label={
                viewMode === "month" ? "Mois suivant" : "Semaine suivante"
              }
              onClick={() => handleNavigate(1)}
            >
              ›
            </button>
          </div>

          {loadError && (
            <p className="calendrier__erreur" role="alert">
              {loadError}
            </p>
          )}
          {isLoading && (
            <p className="calendrier__chargement" role="status">
              Chargement de l'agenda...
            </p>
          )}

          <div
            className={`calendrier__grille ${
              viewMode === "week" ? "calendrier__grille--semaine" : ""
            }`}
          >
            {displayedDays.map((day) => {
              const key = toDateKey(day);
              const isOutsideMonth =
                viewMode === "month" &&
                day.getMonth() !== referenceDate.getMonth();
              const eventCount = eventsByDay[key]?.length ?? 0;
              const densityColor = getDayDensityColor(eventCount);

              const classes = [
                "calendrier__jour",
                isOutsideMonth ? "calendrier__jour--hors" : "",
                key === todayKey ? "calendrier__jour--aujourd-hui" : "",
                key === selectedKey ? "calendrier__jour--actif" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <button
                  key={key}
                  type="button"
                  className={classes}
                  onClick={() => handleSelectDay(day)}
                  aria-label={`${WEEKDAY_NAMES[day.getDay()]} ${day.getDate()} ${MONTH_NAMES[day.getMonth()]} — ${eventCount} évènement${eventCount > 1 ? "s" : ""}`}
                >
                  <span className="calendrier__nom-jour">
                    {WEEKDAY_SHORT_NAMES[mondayBasedWeekday(day)]}
                  </span>
                  <span className="calendrier__num">{day.getDate()}</span>
                  <span
                    className={`calendrier__pastille calendrier__pastille--${densityColor}`}
                    title={`${eventCount} évènement${eventCount > 1 ? "s" : ""}`}
                    aria-hidden="true"
                  >
                    {eventCount > 0 ? eventCount : ""}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className="calendrier__legende"
            aria-label="Légende des pastilles"
          >
            <span>
              <i className="calendrier__point calendrier__pastille--green" /> 0
              évènement
            </span>
            <span>
              <i className="calendrier__point calendrier__pastille--orange" />{" "}
              1–2 évènements
            </span>
            <span>
              <i className="calendrier__point calendrier__pastille--red" /> 3+
              évènements
            </span>
          </div>
        </section>

        <aside className="carte calendrier__details" aria-live="polite">
          <div className="calendrier__details-entete">
            <button
              type="button"
              className="calendrier__retour-mobile"
              aria-label="Retour au calendrier"
              onClick={() => setMobileShowDetail(false)}
            >
              ↩
            </button>
            <h2 className="titre-carte calendrier__date-titre">
              {WEEKDAY_NAMES[selectedDay.getDay()]} {selectedDay.getDate()}{" "}
              {MONTH_NAMES[selectedDay.getMonth()]}
            </h2>
          </div>

          {/* Bloc principal façon maquette : Évènements du jour */}
          <div className="calendrier__bloc-creme">
            <h3 className="calendrier__bloc-titre">Évènement du jour</h3>
            {selectedEvents.length === 0 ? (
              <p className="calendrier__bloc-vide">
                Aucun évènement ce jour-là.
              </p>
            ) : (
              <ul className="calendrier__liste-evenements">
                {selectedEvents.map((ev) => (
                  <li key={ev.id} className="calendrier__item-evenement">
                    <div className="calendrier__item-haut">
                      <strong>{ev.title}</strong>
                      <span className="calendrier__categorie">
                        {CATEGORY_LABELS[ev.type]}
                      </span>
                    </div>
                    {ev.description && (
                      <p className="calendrier__item-desc">{ev.description}</p>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        className="bouton bouton--contour calendrier__btn-supprimer"
                        disabled={isSubmitting}
                        onClick={() => void handleDeleteEvent(ev.id)}
                      >
                        Supprimer
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Les 3 colonnes crème de la maquette : Journée / Quart matin / Quart aprèm */}
          <div className="calendrier__notes-grille">
            <div className="calendrier__note-colonne">
              <h4>Note de la journée</h4>
              {selectedNotes.length === 0 ? (
                <p className="calendrier__note-vide">Aucune note.</p>
              ) : (
                <p className="calendrier__note-texte">
                  {selectedNotes.length} note
                  {selectedNotes.length > 1 ? "s" : ""} et{" "}
                  {selectedEvents.length} évènement
                  {selectedEvents.length > 1 ? "s" : ""} ce jour.
                </p>
              )}
            </div>

            <div className="calendrier__note-colonne">
              <h4>Note quart matin</h4>
              {morningNotes.length === 0 ? (
                <p className="calendrier__note-vide">—</p>
              ) : (
                morningNotes.map((note) => (
                  <div key={note.id}>
                    <p className="calendrier__note-texte">{note.content}</p>
                    {isAdmin && (
                      <button
                        type="button"
                        className="bouton bouton--contour calendrier__btn-supprimer"
                        disabled={isSubmitting}
                        onClick={() => void handleDeleteNote(note.id)}
                      >
                        Supprimer
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="calendrier__note-colonne">
              <h4>Note quart aprèm</h4>
              {eveningNotes.length === 0 ? (
                <p className="calendrier__note-vide">—</p>
              ) : (
                eveningNotes.map((note) => (
                  <div key={note.id}>
                    <p className="calendrier__note-texte">{note.content}</p>
                    {isAdmin && (
                      <button
                        type="button"
                        className="bouton bouton--contour calendrier__btn-supprimer"
                        disabled={isSubmitting}
                        onClick={() => void handleDeleteNote(note.id)}
                      >
                        Supprimer
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {formError && (
            <p className="calendrier__erreur" role="alert">
              {formError}
            </p>
          )}
          {formMessage && (
            <p className="calendrier__succes" role="status">
              {formMessage}
            </p>
          )}

          {/* Boutons d'action en bas (comme sur la maquette 2) */}
          {isAdmin && (
            <>
              <div className="calendrier__actions">
                <button
                  type="button"
                  className="bouton bouton--pointille calendrier__btn-action"
                  onClick={() => {
                    setShowEventForm((open) => !open);
                    setShowNoteForm(false);
                    setFormError(null);
                    setFormMessage(null);
                  }}
                >
                  {showEventForm
                    ? "Fermer le formulaire"
                    : "Ajouter un évènement"}
                </button>

                <button
                  type="button"
                  className="bouton bouton--contour calendrier__btn-action"
                  onClick={() => {
                    setShowNoteForm((open) => !open);
                    setShowEventForm(false);
                    setFormError(null);
                    setFormMessage(null);
                  }}
                >
                  {showNoteForm
                    ? "Fermer la note"
                    : "Ajouter une note de quart"}
                </button>
              </div>

              {showEventForm && (
                <form
                  className="calendrier__formulaire"
                  onSubmit={handleCreateEvent}
                >
                  <label className="calendrier__champ">
                    <span>Titre</span>
                    <input
                      type="text"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      placeholder="Ex : Purge des conduits secteur 3"
                      required
                    />
                  </label>

                  <label className="calendrier__champ">
                    <span>Catégorie</span>
                    <select
                      value={eventType}
                      onChange={(e) =>
                        setEventType(e.target.value as CalendarCategory)
                      }
                    >
                      <option value="SUPPLY">Approvisionnement</option>
                      <option value="MAINTENANCE">Maintenance</option>
                      <option value="CURFEW">Couvre-feu</option>
                      <option value="OTHER">Autre</option>
                    </select>
                  </label>

                  <label className="calendrier__champ">
                    <span>Description</span>
                    <textarea
                      rows={3}
                      value={eventDescription}
                      onChange={(e) => setEventDescription(e.target.value)}
                      placeholder="Détails de l'évènement..."
                    />
                  </label>

                  <button
                    type="submit"
                    className="bouton bouton--plein"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Enregistrement..." : "Valider l'évènement"}
                  </button>
                </form>
              )}

              {showNoteForm && (
                <form
                  className="calendrier__formulaire"
                  onSubmit={handleCreateNote}
                >
                  <label className="calendrier__champ">
                    <span>Quart</span>
                    <select
                      value={notePeriod}
                      onChange={(e) =>
                        setNotePeriod(e.target.value as ShiftPeriod)
                      }
                    >
                      <option value="MORNING">Quart matin</option>
                      <option value="EVENING">Quart aprèm / soir</option>
                    </select>
                  </label>

                  <label className="calendrier__champ">
                    <span>Contenu de la note</span>
                    <textarea
                      rows={3}
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder="Consigne ou observation pour la relève..."
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    className="bouton bouton--plein"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Enregistrement..." : "Enregistrer la note"}
                  </button>
                </form>
              )}
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
