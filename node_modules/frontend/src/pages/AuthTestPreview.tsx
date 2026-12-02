import { useEffect, useRef, useState } from 'react';
import { GearLoaderOverlay } from '../components/GearLoaderOverlay';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';

type AuthView = 'login' | 'register';

interface AuthTestPreviewProps {
  initialView?: AuthView;
}

const SWAP_DELAY_MS = 220;
const TOTAL_TRANSITION_MS = 480;

// Composant isolé pour tester uniquement Connexion <-> Inscription avec transition
export function AuthTestPreview({ initialView = 'login' }: AuthTestPreviewProps) {
  const [view, setView] = useState<AuthView>(initialView);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState('Ouverture du sas...');

  const swapTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
      if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);
    };
  }, []);

  const navigateWithTransition = (targetView: AuthView) => {
    if (isTransitioning || targetView === view) return;

    if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
    if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);

    setTransitionLabel(
      targetView === 'register' ? 'Ouverture du registre...' : 'Accès aux portes de la colonie...'
    );
    setIsTransitioning(true);

    swapTimerRef.current = window.setTimeout(() => {
      setView(targetView);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }, SWAP_DELAY_MS);

    endTimerRef.current = window.setTimeout(() => {
      setIsTransitioning(false);
    }, TOTAL_TRANSITION_MS);
  };

  return (
    <>
      <GearLoaderOverlay visible={isTransitioning} label={transitionLabel} />

      <div key={view} className="colony-page-enter">
        {view === 'register' ? (
          <RegisterPage onNavigateToLogin={() => navigateWithTransition('login')} />
        ) : (
          <LoginPage onNavigateToRegister={() => navigateWithTransition('register')} />
        )}
      </div>
    </>
  );
}
