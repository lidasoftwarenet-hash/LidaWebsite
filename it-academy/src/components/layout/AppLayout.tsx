import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { SearchOverlay } from '../search/SearchOverlay';
import { LevelUpModal } from '../progression/LevelUpModal';
import { AchievementUnlock } from '../progression/AchievementUnlock';
import { XPGainToast } from '../progression/XPGainToast';
import { RadioPlayerBar } from '../radio/RadioPlayerBar';
import { useUIStore } from '../../store/uiStore';
import { useEffect } from 'react';

export function AppLayout() {
  useUIStore();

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
    <div className="flex h-screen dark:bg-[#070b14] bg-slate-900 overflow-hidden" dir="rtl">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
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
