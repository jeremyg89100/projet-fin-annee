import { useEffect, useState } from 'react';

/** Compte à rebours en secondes, utilisé pour bloquer temporairement un bouton « Renvoyer ». */
export function useCountdown() {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  return { secondsLeft, isRunning: secondsLeft > 0, start: setSecondsLeft };
}
