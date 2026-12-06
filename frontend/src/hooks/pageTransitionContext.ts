import { createContext } from 'react';

export type NavigateWithTransition = (path: string) => void;

export const PageTransitionContext = createContext<NavigateWithTransition | null>(null);
