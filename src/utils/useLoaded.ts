import { useCallback, useEffect, useRef, useState } from 'react';

export interface Loaded<T> {
  /** Stays on screen while the same thing loads again. */
  data: T | null;
  loading: boolean;
  error: unknown;
  reload: () => Promise<void>;
}

/**
 * Loads something for a page and loads it again whenever `loadKey` changes. Only the newest
 * request counts, so a slow old answer cannot replace a newer one.
 */
export function useLoaded<T>(load: () => Promise<T>, loadKey: string): Loaded<T> {
  const loadRef = useRef(load);
  loadRef.current = load;
  const newestRequest = useRef(0);
  const [state, setState] = useState<Omit<Loaded<T>, 'reload'>>({
    data: null, loading: true, error: null,
  });

  const reload = useCallback(async () => {
    newestRequest.current += 1;
    const request = newestRequest.current;
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const data = await loadRef.current();
      if (request === newestRequest.current) setState({ data, loading: false, error: null });
    } catch (error) {
      // Old rows under new filters would be wrong, so a failure clears them.
      if (request === newestRequest.current) setState({ data: null, loading: false, error });
    }
  }, []);

  useEffect(() => {
    void reload();
    return () => { newestRequest.current += 1; };
  }, [reload, loadKey]);

  return { ...state, reload };
}
