import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageTransitionContext, type NavigateWithTransition } from '../../hooks/pageTransitionContext';
import { PATHS } from '../../routes/paths';
import { GearLoaderOverlay } from '../ui/GearLoaderOverlay';

/** L'écran est couvert à 220 ms (changement de page), l'overlay disparaît à 480 ms. */
const SWAP_DELAY_MS = 220;
const TOTAL_DURATION_MS = 480;

const LABELS: Record<string, string> = {
  [PATHS.home]: 'Retour à la colonie...',
  [PATHS.login]: 'Accès aux portes de la colonie...',
  [PATHS.register]: 'Ouverture du registre...',
};

/** Affiche l'overlay à rouages et change de page pendant qu'il couvre l'écran. */
export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [label, setLabel] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  };

  useEffect(() => clearTimers, []);

  const navigateWithTransition = useCallback<NavigateWithTransition>(
    (path) => {
      if (label !== null || path === location.pathname) return;

      clearTimers();
      setLabel(LABELS[path] ?? 'Chargement...');
      timers.current = [
        window.setTimeout(() => {
          navigate(path);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }, SWAP_DELAY_MS),
        window.setTimeout(() => setLabel(null), TOTAL_DURATION_MS),
      ];
    },
    [label, location.pathname, navigate],
  );

  return (
    <PageTransitionContext.Provider value={navigateWithTransition}>
      <GearLoaderOverlay visible={label !== null} label={label ?? undefined} />
      {children}
    </PageTransitionContext.Provider>
  );
}
