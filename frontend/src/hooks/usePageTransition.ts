import { useContext } from 'react';
import { PageTransitionContext, type NavigateWithTransition } from './pageTransitionContext';

/** Change de page avec l'overlay à rouages (nécessite <PageTransitionProvider>). */
export function usePageTransition(): NavigateWithTransition {
  const navigateWithTransition = useContext(PageTransitionContext);
  if (!navigateWithTransition) {
    throw new Error('usePageTransition doit être utilisé dans <PageTransitionProvider>.');
  }
  return navigateWithTransition;
}
