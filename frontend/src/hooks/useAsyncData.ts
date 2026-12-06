import { useEffect, useState, type DependencyList } from 'react';
import { getErrorMessage } from '../utils/errors';

interface AsyncState<T> {
  /** Dépendances pour lesquelles `data`/`error` ont été obtenus (`null` avant la première réponse). */
  loadedFor: DependencyList | null;
  data: T | null;
  error: string | null;
}

const sameDeps = (a: DependencyList | null, b: DependencyList) =>
  a !== null && a.length === b.length && a.every((value, index) => Object.is(value, b[index]));

/**
 * Charge des données au montage (et quand `deps` change), en ignorant les réponses
 * arrivées après un changement de page. `setData` permet de mettre à jour le résultat localement.
 */
export function useAsyncData<T>(load: () => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<AsyncState<T>>({ loadedFor: null, data: null, error: null });

  useEffect(() => {
    let isCancelled = false;

    load()
      .then((data) => {
        if (!isCancelled) setState({ loadedFor: deps, data, error: null });
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setState({ loadedFor: deps, data: null, error: getErrorMessage(error, 'Une erreur est survenue.') });
        }
      });

    return () => {
      isCancelled = true;
    };
    // `load` change à chaque rendu : ce sont les `deps` fournies qui décident du rechargement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const isLoading = !sameDeps(state.loadedFor, deps);

  const setData = (update: (current: T | null) => T | null) =>
    setState((current) => ({ ...current, data: update(current.data) }));

  return { data: state.data, error: isLoading ? null : state.error, isLoading, setData };
}
