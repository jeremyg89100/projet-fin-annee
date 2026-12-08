export const WEEKDAY_SHORT_NAMES = [
  "Lun",
  "Mar",
  "Mer",
  "Jeu",
  "Ven",
  "Sam",
  "Dim",
];
export const WEEKDAY_NAMES = [
  "Dimanche",
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
];
export const MONTH_NAMES = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

export type CalendarViewMode = "month" | "week";
export type DayDensityColor = "green" | "orange" | "red";

export function getTodayLocal(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Clé `AAAA-MM-JJ` en heure locale (pas d'effet de fuseau comme avec toISOString). */
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Index du jour dans une semaine qui commence le lundi (0 = lundi). */
export function mondayBasedWeekday(date: Date): number {
  return (date.getDay() + 6) % 7;
}

/** Jours à afficher pour un mois : les derniers jours du mois précédent pour caler le lundi, puis le mois entier. */
export function getMonthGrid(year: number, month: number): Date[] {
  const leadingDays = mondayBasedWeekday(new Date(year, month, 1));
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days: Date[] = [];
  for (let offset = leadingDays; offset > 0; offset--)
    days.push(new Date(year, month, 1 - offset));
  for (let day = 1; day <= daysInMonth; day++)
    days.push(new Date(year, month, day));
  return days;
}

export function getWeekGrid(referenceDate: Date): Date[] {
  const mondatOffset = mondayBasedWeekday(referenceDate);
  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - mondatOffset,
  );

  return Array.from(
    { length: 7 },
    (_, index) =>
      new Date(
        monday.getFullYear(),
        monday.getMonth(),
        monday.getDate() + index,
      ),
  );
}

export function getCalendarDateRange(
  referenceDate: Date,
  view: CalendarViewMode,
): { start: string; end: string } {
  if (view === "week") {
    const weekDays = getWeekGrid(referenceDate);
    return {
      start: toDateKey(weekDays[0]),
      end: toDateKey(weekDays[6]),
    };
  }

  const firstDay = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    1,
  );
  const lastDay = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + 1,
    0,
  );
  return {
    start: toDateKey(firstDay),
    end: toDateKey(lastDay),
  };
}

export function shiftReferenceDate(
  referenceDate: Date,
  view: CalendarViewMode,
  delta: number,
): Date {
  if (view === "week") {
    return new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() + delta * 7,
    );
  }

  return new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + delta,
    1,
  );
}

export function formatPeriodTitle(
  referenceDate: Date,
  view: CalendarViewMode,
): string {
  if (view === "month") {
    return `${MONTH_NAMES[referenceDate.getMonth()]} ${referenceDate.getFullYear()}`;
  }

  const weekDays = getWeekGrid(referenceDate);
  const first = weekDays[0];
  const last = weekDays[6];
  const firstMonth = MONTH_NAMES[first.getMonth()].slice(0, 4);
  const lastMonth = MONTH_NAMES[last.getMonth()].slice(0, 4);

  if (first.getMonth() === last.getMonth()) {
    return `${first.getDate()} – ${last.getDate()} ${MONTH_NAMES[last.getMonth()]} ${last.getFullYear()}`;
  }

  return `${first.getDate()} ${firstMonth}. – ${last.getDate()} ${lastMonth}. ${last.getFullYear()}`;
}

export function getDayDensityColor(eventCount: number): DayDensityColor {
  if (eventCount === 0) return "green";
  if (eventCount <= 2) return "orange";
  return "red";
}
