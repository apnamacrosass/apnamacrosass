'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { areaOf, nameOf, taxonomy } from '@/lib/data';
import { I18nProvider, useI18n } from '@/lib/i18n';
import { norm } from '@/lib/list';
import { MAIN, OWNER, SITE, YEAR } from '@/lib/site';
import { LANGS, LANG_NAMES, type Lang } from '@/i18n/ui';
import { Icon } from './Icon';
import { AddProvider } from './AddToPlaylist';

export function Shell({ children }: { children: ReactNode }) {
  return <I18nProvider><AddProvider><Frame>{children}</Frame></AddProvider></I18nProvider>;
}

function Frame({ children }: { children: ReactNode }) {
  const { t } = useI18n(), path = usePathname();
  const [drawer, setDrawer] = useState(false), [side, setSide] = useState(true);
  useEffect(() => { try { setSide(localStorage.getItem('apnama-videos-side') !== '0'); } catch { /* default */ } }, []);
  useEffect(() => setDrawer(false), [path]);
  useEffect(() => {
    if (!drawer) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false);
    addEventListener('keydown', esc); document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [drawer]);
  const toggle = () => {
    if (!matchMedia('(min-width: 1024px)').matches) return setDrawer(d => !d);
    setSide(s => { try { localStorage.setItem('apnama-videos-side', s ? '0' : '1'); } catch { /* not kept */ } return !s; });
  };
  const watching = path.startsWith('/watch');
  const showSide = side && !watching;
  return (
    <>
      <a href="#main" className="btn btn-main absolute start-2 -top-20 z-50 focus:top-2">{t('skip')}</a>
      <Header onMenu={toggle} open={showSide} watching={watching} />
      <div className="flex">
        {showSide && <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-72 flex-none overflow-y-auto border-e border-line lg:block"><Sidebar /></aside>}
        {drawer && (
          <div className={`fixed inset-0 z-40 ${watching ? '' : 'lg:hidden'}`}>
            <button className="absolute inset-0 bg-black/60" aria-label={t('closeMenu')} onClick={() => setDrawer(false)} />
            <div role="dialog" aria-modal="true" aria-label={t('menu')} className="absolute inset-y-0 start-0 flex w-[min(20rem,88vw)] flex-col overflow-y-auto border-e border-line bg-bg">
              <div className="flex items-center justify-between p-3 ps-5"><b>{t('menu')}</b><button autoFocus className="btn btn-icon" aria-label={t('closeMenu')} onClick={() => setDrawer(false)}><Icon name="close" /></button></div>
              <Sidebar mobile />
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <main id="main" tabIndex={-1} className="min-h-[calc(100dvh-4rem)] flex-1 px-4 py-6 outline-none sm:px-6">{children}</main>
          <footer className="border-t border-line px-4 py-6 text-sm text-mute sm:px-6">
            <p className="text-ink"><a className="underline underline-offset-4" href="https://hackertube.org" target="_blank" rel="noopener">{t('dataFrom')}</a> · <a className="underline underline-offset-4" href="https://opendatacommons.org/licenses/by/1-0/" target="_blank" rel="noopener">ODC-By</a> · <a className="underline underline-offset-4" href="https://huggingface.co/datasets/open-index/hacker-news" target="_blank" rel="noopener">open-index/hacker-news</a></p>
            <p className="mt-2 max-w-3xl">{t('disclaimer')}</p>
            <p className="mt-2"><a className="inline-flex min-h-11 items-center text-ink underline underline-offset-4" href={MAIN}>{SITE}: {t('website')}</a></p>
            <p lang="en" dir="ltr">© {YEAR} {OWNER}. All Rights Reserved. <a className="underline underline-offset-4" href={`${MAIN}policy.html#copyright`}>Videos belong to their channels.</a></p>
          </footer>
        </div>
      </div>
    </>
  );
}

const NAV = [['/', 'home'], ['/categories/', 'categories'], ['/browse/', 'allVideos'], ['/playlists/', 'myPlaylists']] as const;

function Header({ onMenu, open, watching }: { onMenu: () => void; open: boolean; watching: boolean }) {
  const { t, lang, setLang } = useI18n(), router = useRouter(), path = usePathname();
  const [q, setQ] = useState('');
  useEffect(() => { setQ(new URLSearchParams(location.search).get('q') ?? ''); }, [path]);
  const theme = () => {
    const d = document.documentElement, next = d.dataset.theme === 'light' ? 'dark' : 'light';
    d.dataset.theme = next; try { localStorage.setItem('apnama-theme', next === 'light' ? 'white' : 'dark'); } catch { /* not kept */ }
  };
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg">
      <div className="flex h-16 items-center gap-2 px-2 sm:gap-3 sm:px-4">
        <button className="btn btn-icon border-transparent bg-transparent" aria-label={t(watching ? 'menu' : open ? 'hideSidebar' : 'showSidebar')} onClick={onMenu}><Icon name="menu" /></button>
        <a href={MAIN} title={t('website')} className="flex min-h-11 min-w-11 items-center gap-2 text-lg font-extrabold tracking-tight"><img src={`${MAIN}assets/ams-logo.svg`} alt={SITE} width={36} height={36} className="size-9 flex-none" /><span className="hidden md:inline" aria-hidden="true">{SITE}</span></a>
        <nav className="ms-2 hidden gap-1 xl:flex">{NAV.map(([h, k]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined} className="flex min-h-11 items-center whitespace-nowrap rounded-lg px-2.5 text-sm font-semibold text-mute hover:text-ink aria-[current]:text-ink">{t(k)}</Link>)}</nav>
        <form role="search" className="ms-auto hidden flex-1 gap-2 sm:flex sm:max-w-md" onSubmit={e => { e.preventDefault(); router.push(q.trim() ? `/browse/?q=${encodeURIComponent(q.trim())}` : '/browse/'); }}>
          <input type="search" className="field min-w-0 flex-1" maxLength={100} value={q} onChange={e => setQ(e.target.value)} placeholder={t('searchHint')} aria-label={t('searchHint')} />
          <button className="btn btn-icon" aria-label={t('search')}><Icon name="search" /></button>
        </form>
        <Link href="/browse/" className="btn btn-icon ms-auto sm:hidden" aria-label={t('search')}><Icon name="search" /></Link>
        <label className="flex items-center gap-1"><span className="hidden text-mute sm:inline"><Icon name="globe" /></span><select className="field px-2 font-semibold" aria-label={t('language')} value={lang} onChange={e => setLang(e.target.value as Lang)}>{LANGS.map(l => <option key={l} value={l} lang={l}>{LANG_NAMES[l]}</option>)}</select></label>
        <button className="btn btn-icon" aria-label={t('theme')} onClick={theme}><Icon name="theme" /></button>
      </div>
    </header>
  );
}

function Sidebar({ mobile }: { mobile?: boolean }) {
  const { t, lang, num } = useI18n(), path = usePathname();
  const here = path.match(/^\/category\/([\w-]+)/)?.[1], hereArea = here && (areaOf.get(here) ?? here);
  const [find, setFind] = useState(''), [open, setOpen] = useState<Record<string, boolean>>({});
  // Keep the chosen format while moving between topics.
  const [f, setF] = useState('');
  useEffect(() => { const on = () => setF(new URLSearchParams(location.search).get('f') ?? ''); on(); addEventListener('apnama-videos:url', on); return () => removeEventListener('apnama-videos:url', on); }, [path]);
  const link = (id: string) => `/category/${id}/${here && f ? `?f=${encodeURIComponent(f)}` : ''}`;
  const word = norm(find.trim());
  return (
    <nav aria-label={t('categories')} className="p-3 text-[.94rem]">
      <ul className={`mb-3 border-b border-line pb-3 ${mobile ? '' : 'xl:hidden'}`}><li><a href={MAIN} className="flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold text-link hover:bg-panel"><Icon name="chevron" size={18} /> {SITE}</a></li>{NAV.map(([h, k]) => <li key={h}><Link href={h} aria-current={path === h ? 'page' : undefined} className="flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-panel aria-[current]:bg-panel2">{t(k)}</Link></li>)}</ul>
      <input type="search" className="field mb-2 w-full" value={find} onChange={e => setFind(e.target.value)} placeholder={t('findTopic')} aria-label={t('findTopic')} />
      <ul>
        {taxonomy.areas.map(a => {
          const hit = (id: string) => norm(nameOf(id, lang)).includes(word) || norm(nameOf(id, 'en')).includes(word);
          const all = !word || hit(a.id), topics = a.topics.filter(x => all || hit(x.id));
          if (!topics.length) return null;
          const isOpen = word ? true : open[a.id] ?? a.id === hereArea;
          return (
            <li key={a.id}>
              <div className={`flex items-center rounded-lg hover:bg-panel ${here === a.id ? 'bg-panel2' : ''}`}>
                <button className="grid size-11 flex-none place-items-center text-mute" aria-expanded={isOpen} aria-label={nameOf(a.id, lang)} onClick={() => setOpen(o => ({ ...o, [a.id]: !isOpen }))}><span className={isOpen ? 'rotate-90' : ''}><Icon name="chevron" size={18} flip={!isOpen} /></span></button>
                <Link href={link(a.id)} aria-current={here === a.id ? 'page' : undefined} className="flex min-h-11 flex-1 items-center gap-2 py-1.5 pe-3 font-semibold leading-snug"><span className="flex-1">{nameOf(a.id, lang)}</span><span className="text-xs font-normal text-mute">{num(a.count)}</span></Link>
              </div>
              {isOpen && <ul className="mb-2 ms-5 border-s border-line ps-2">{topics.map(x => <li key={x.id}><Link href={link(x.id)} aria-current={here === x.id ? 'page' : undefined} className="flex min-h-10 items-center gap-2 rounded-lg px-3 py-1.5 leading-snug text-mute hover:bg-panel hover:text-ink aria-[current]:bg-panel2 aria-[current]:font-semibold aria-[current]:text-ink"><span className="flex-1">{nameOf(x.id, lang)}</span><span className="text-xs">{num(x.count)}</span></Link></li>)}</ul>}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
