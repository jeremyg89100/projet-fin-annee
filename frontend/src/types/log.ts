/** Une entrée du journal d'erreurs, normalisée pour l'affichage. */
export interface LogEntry {
  id: string;
  date: string | null;
  level: string | null;
  message: string;
  method: string | null;
  url: string | null;
  status: number | null;
  /** L'entrée telle que renvoyée par le backend, affichée en JSON. */
  raw: unknown;
}
