import { useEffect, useRef, useState } from 'react';
import { GearLoaderOverlay } from './components/GearLoaderOverlay';
import Accueil from './pages/Accueil';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import './styles/accueil.css';
import './styles/FrontAuthTest.css';

type AppPage = 'accueil' | 'login' | 'register';

// Durée du changement de page (échange au milieu du fondu, fin de l'overlay à 480ms)
const SWAP_DELAY_MS = 220;
const TOTAL_TRANSITION_MS = 480;

const TRANSITION_LABELS: Record<AppPage, string> = {
  accueil: 'Retour à la colonie...',
  login: 'Accès aux portes de la colonie...',
  register: 'Ouverture du registre...',
};

function App() {
  const [page, setPage] = useState<AppPage>('accueil');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState(TRANSITION_LABELS.accueil);

  // Refs pour nettoyer les timers si l'utilisateur change vite de page ou quitte le composant
  const swapTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
      if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);
    };
  }, []);

  // Lance l'overlay à rouages, change la vue au moment où l'écran est couvert, puis masque l'overlay
  const navigateTo = (targetPage: AppPage) => {
    if (isTransitioning || targetPage === page) return;

    if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
    if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);

    setTransitionLabel(TRANSITION_LABELS[targetPage]);
    setIsTransitioning(true);

    swapTimerRef.current = window.setTimeout(() => {
      setPage(targetPage);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }, SWAP_DELAY_MS);

    endTimerRef.current = window.setTimeout(() => {
      setIsTransitioning(false);
    }, TOTAL_TRANSITION_MS);
  };

  return (
    <>
      <GearLoaderOverlay visible={isTransitioning} label={transitionLabel} />

      <div key={page} className="colony-page-enter">
        {page === 'accueil' && (
          <Accueil
            onNavigateToLogin={() => navigateTo('login')}
            onNavigateToRegister={() => navigateTo('register')}
          />
        )}

        {page === 'login' && (
          <LoginPage
            onNavigateToHome={() => navigateTo('accueil')}
            onNavigateToRegister={() => navigateTo('register')}
          />
        )}

        {page === 'register' && (
          <RegisterPage
            onNavigateToHome={() => navigateTo('accueil')}
            onNavigateToLogin={() => navigateTo('login')}
          />
        )}
      </div>
    </>
  );
}

export default App;
