const priceFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

/** 120.5 → « 120,50 € » */
export function formatPrice(value: number | string): string {
  return priceFormatter.format(Number(value));
}

/** « 2026-12-01 » → « 1 décembre 2026 » ; ajoute l'heure si la date en contient une. */
export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    ...(value.includes('T') && { timeStyle: 'short' as const }),
  }).format(new Date(value));
}

const compactFormatter = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });

/** Nombre court : 9300 → « 9,3 k ». */
export function formatCompactNumber(value: number): string {
  return compactFormatter.format(value);
}
