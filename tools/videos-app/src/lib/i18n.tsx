'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LANGS, UI, type Key, type Lang } from '@/i18n/ui';

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key, vars?: Record<string, string | number>) => string; num: (n: number) => string };
const I18n = createContext<Ctx | null>(null);
const isLang = (x: unknown): x is Lang => LANGS.includes(x as Lang);

export function I18nProvider({ children }: { children: ReactNode }) {
  // Pages are pre-built in English, so the first render must match; the reader's language follows at once.
  const [lang, set] = useState<Lang>('en');
  useEffect(() => { const l = document.documentElement.lang; if (isLang(l)) set(l); }, []);
  const setLang = useCallback((l: Lang) => {
    set(l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
    try { localStorage.setItem('apnama-videos-lang', l); } catch { /* the choice lasts for this visit */ }
  }, []);
  const value = useMemo<Ctx>(() => {
    const f = new Intl.NumberFormat(lang);
    const num = (n: number) => f.format(n);
    return { lang, setLang, num, t: (k, vars) => UI[lang][k].replace(/\{(\w+)\}/g, (_, v: string) => { const x = vars?.[v]; return typeof x === 'number' ? num(x) : x ?? ''; }) };
  }, [lang, setLang]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}
export function useI18n() { const c = useContext(I18n); if (!c) throw new Error('I18nProvider is missing'); return c; }
