import { useState } from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import {
  MONTH_NAMES,
  WEEKDAY_NAMES,
  WEEKDAY_SHORT_NAMES,
  getMonthGrid,
  mondayBasedWeekday,
  toDateKey,
} from '../utils/calendar';
import '../styles/pages/calendar.css';

interface CalendarEvent {
  name: string;
  description: string;
}

const EVENTS_BY_DAY: Record<string, CalendarEvent[]> = {
  '2026-12-02': [{ name: "Nom de l'évent", description: 'Description' }],
  '2026-12-14': [{ name: "Nom de l'évent", description: 'Description' }],
  '2026-12-18': [{ name: "Nom de l'évent", description: 'Description' }],
};

const INITIAL_DAY = new Date(2026, 11, 2);

export function CalendarPage() {
  const [displayedMonth, setDisplayedMonth] = useState({ year: INITIAL_DAY.getFullYear(), month: INITIAL_DAY.getMonth() });
  const [selectedDay, setSelectedDay] = useState(INITIAL_DAY);

  const { year, month } = displayedMonth;
  const selectedKey = toDateKey(selectedDay);
  const selectedEvents = EVENTS_BY_DAY[selectedKey] ?? [];

  const changeMonth = (delta: number) => {
    const firstDay = new Date(year, month + delta, 1);
    setDisplayedMonth({ year: firstDay.getFullYear(), month: firstDay.getMonth() });
  };

  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Journal de bord" title="Agenda" />

      <div className="contenu calendrier">
        <section className="calendrier__mois" aria-label={`${MONTH_NAMES[month]} ${year}`}>
          <div className="calendrier__navigation">
            <button
              type="button"
              className="calendrier__fleche"
              aria-label="Mois précédent"
              onClick={() => changeMonth(-1)}
            >
              ‹
            </button>
            <h2 className="calendrier__titre-mois">{MONTH_NAMES[month]}</h2>
            <button type="button" className="calendrier__fleche" aria-label="Mois suivant" onClick={() => changeMonth(1)}>
              ›
            </button>
          </div>

          <div className="calendrier__grille">
            {getMonthGrid(year, month).map((day) => {
              const key = toDateKey(day);
              const eventCount = EVENTS_BY_DAY[key]?.length ?? 0;
              const classes = [
                'calendrier__jour',
                day.getMonth() !== month ? 'calendrier__jour--hors' : '',
                key === selectedKey ? 'calendrier__jour--actif' : '',
              ].join(' ');

              return (
                <button key={key} type="button" className={classes} onClick={() => setSelectedDay(day)}>
                  <span className="calendrier__nom-jour">{WEEKDAY_SHORT_NAMES[mondayBasedWeekday(day)]}</span>
                  <span className="calendrier__num">{day.getDate()}</span>
                  {eventCount > 0 && (
                    <span className="calendrier__badge" aria-label={`${eventCount} évènement`}>
                      {eventCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <aside className="carte calendrier__details" aria-live="polite">
          <h2 className="titre-carte">
            {WEEKDAY_NAMES[selectedDay.getDay()]} {selectedDay.getDate()} {MONTH_NAMES[selectedDay.getMonth()]}
          </h2>
          <p className="calendrier__sous-titre">Nouveaux évènements</p>
          {selectedEvents.length === 0 && <p className="calendrier__aucun">Aucun évènement ce jour-là.</p>}
          {selectedEvents.map((event, index) => (
            <article key={index} className="calendrier__evenement">
              <h3>{event.name}</h3>
              <p>{event.description}</p>
            </article>
          ))}
        </aside>
      </div>
    </main>
  );
}
