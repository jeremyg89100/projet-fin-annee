import type { PriceTrend } from '../types/product';

const STORAGE_KEY = 'colonie.prices';

/** Dernier prix vu et celui d'avant (uniquement quand il a changé). */
interface PriceRecord {
  current: number;
  previous?: number;
}

type PriceHistory = Record<string, PriceRecord>;

function readHistory(): PriceHistory {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as unknown;
    return saved && typeof saved === 'object' ? (saved as PriceHistory) : {};
  } catch {
    return {};
  }
}

function writeHistory(history: PriceHistory) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Stockage indisponible (navigation privée, quota) : on se passe de l'historique.
  }
}

function toTrend({ current, previous }: PriceRecord): PriceTrend {
  if (previous === undefined || previous === current) return 'flat';
  return current > previous ? 'up' : 'down';
}

/**
 * Tendance vue par ce navigateur : compare chaque prix au dernier prix différent déjà affiché.
 * La flèche reste donc la même tant que le prix ne rebouge pas, même en rechargeant la page.
 * Sert quand le backend ne renvoie pas la tendance.
 */
export function trendsSinceLastChange(products: { id: string; price: number }[]): Map<string, PriceTrend> {
  const history = readHistory();
  const trends = new Map<string, PriceTrend>();

  for (const { id, price } of products) {
    const record = history[id];
    if (!record) history[id] = { current: price };
    else if (record.current !== price) history[id] = { current: price, previous: record.current };
    trends.set(id, toTrend(history[id]));
  }

  writeHistory(history);
  return trends;
}
