'use client';
import { useCallback, useEffect, useState } from 'react';

type State<T> = { data: T | null; error: boolean };
/** Runs a loader. `load` must be stable (module function or useCallback); pass null to wait. */
export function useLoad<T>(load: (() => Promise<T>) | null) {
  const [state, set] = useState<State<T>>({ data: null, error: false });
  const [n, bump] = useState(0);
  useEffect(() => {
    let live = true;
    set(s => (s.error || s.data ? { data: null, error: false } : s));
    load?.().then(data => live && set({ data, error: false }), () => live && set({ data: null, error: true }));
    return () => { live = false; };
  }, [load, n]);
  return { ...state, retry: useCallback(() => bump(x => x + 1), []) };
}
