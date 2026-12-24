import { Outlet, useLocation, useParams } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { SearchOverlay } from '../search/SearchOverlay';
import { LevelUpModal } from '../progression/LevelUpModal';
import { AchievementUnlock } from '../progression/AchievementUnlock';
import { XPGainToast } from '../progression/XPGainToast';
import { RadioPlayerBar } from '../radio/RadioPlayerBar';
import { useUIStore } from '../../store/uiStore';
import { Suspense, useEffect, useRef, useState } from 'react';

export function AppLayout() {
  const { sidebarOpen, setSidebarOpen, searchOpen } = useUIStore();
  const { chapterId } = useParams();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 1023px)').matches);

  useEffect(() => {
    const query = matchMedia('(max-width: 1023px)');
    function sync() {
      setCompact(query.matches);
      setSidebarOpen(!query.matches);
    }
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [setSidebarOpen]);

  useEffect(() => {
    main.current?.scrollTo(0, 0);
    if (compact) setSidebarOpen(false);
  }, [pathname, compact, setSidebarOpen]);

  useEffect(() => {
    if (searchOpen && compact) setSidebarOpen(false);
    if (compact && sidebarOpen && !searchOpen) drawer.current?.showModal();
    else drawer.current?.close();
  }, [compact, sidebarOpen, searchOpen, setSidebarOpen]);

  // Global keyboard shortcut for search
  const setSearchOpen = useUIStore(s => s.setSearchOpen);
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [setSearchOpen]);

  return (
    <div className="academy flex h-dvh dark:bg-[#070b14] bg-slate-900 overflow-hidden" dir="rtl">
      {compact ? (
        <dialog className="drawer" ref={drawer} aria-label="ניווט"
          onCancel={() => setSidebarOpen(false)}
          onClick={event => {
            if (event.target === event.currentTarget || (event.target as Element).closest('a')) setSidebarOpen(false);
          }}>
          <Sidebar key={chapterId} />
        </dialog>
      ) : <Sidebar key={chapterId} />}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopBar />
        <main ref={main} className="flex-1 overflow-y-auto">
          <Suspense fallback={<p role="status" className="p-6 text-slate-300">טוען…</p>}>
            <Outlet />
          </Suspense>
        </main>
        <RadioPlayerBar />
      </div>
      <SearchOverlay />
      <LevelUpModal />
      <AchievementUnlock />
      <XPGainToast />
    </div>
  );
}
