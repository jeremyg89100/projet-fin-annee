export const WEEKDAY_SHORT_NAMES = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const WEEKDAY_NAMES = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
export const MONTH_NAMES = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

/** Clé `AAAA-MM-JJ` en heure locale (pas d'effet de fuseau comme avec toISOString). */
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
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
  for (let offset = leadingDays; offset > 0; offset--) days.push(new Date(year, month, 1 - offset));
  for (let day = 1; day <= daysInMonth; day++) days.push(new Date(year, month, day));
  return days;
}
