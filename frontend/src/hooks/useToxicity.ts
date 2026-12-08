import { useEffect, useState } from "react";
import { getLatestToxicity, TOXICITY_CHANGED_EVENT } from "../api/toxicityApi";

const REFRESH_INTERVAL_MS = 15_000;

/**
 * Dernière mesure de toxicité, rafraîchie toutes les 15 secondes (en pause quand l'onglet est caché).
 * `level` vaut `null` tant qu'aucune mesure n'a pu être lue ; en cas d'erreur, la dernière mesure est gardée.
 */
export function useToxicity() {
  const [level, setLevel] = useState<number | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    let isActive = true;

    const refresh = async () => {
      if (document.hidden) return;
      try {
        const value = await getLatestToxicity();
        if (!isActive) return;
        setLevel(value);
        setIsOffline(false);
      } catch {
        if (isActive) setIsOffline(true);
      }
    };

    const handleManualChange = (event: Event) => {
      const nextLevel = (event as CustomEvent<number>).detail;
      if (typeof nextLevel === "number" && Number.isFinite(nextLevel)) {
        setLevel(nextLevel);
        setIsOffline(false);
      }
    };

    void refresh();
    const timer = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener(TOXICITY_CHANGED_EVENT, handleManualChange);

    return () => {
      isActive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener(TOXICITY_CHANGED_EVENT, handleManualChange);
    };
  }, []);

  return { level, isOffline };
}
