import { Menu, Search, Sun, Moon, PanelLeftOpen, PanelLeftClose, Pencil, X } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { Button } from '../ui/Button';

export function TopBar() {
  const { theme, toggleTheme, sidebarOpen, toggleSidebar, editMode, setEditMode, setSearchOpen } = useUIStore();

  return (
    <header className="h-14 flex items-center gap-3 px-5 border-b dark:border-white/[0.05] border-slate-800/60 dark:bg-[#060a11]/95 bg-slate-900/95 backdrop-blur-md flex-shrink-0 z-10">
      <button
        aria-expanded={sidebarOpen} onClick={toggleSidebar}
        className="p-2 rounded-lg dark:text-slate-500 text-slate-400 dark:hover:bg-white/[0.06] hover:bg-white/[0.1] transition-colors"
        title={sidebarOpen ? 'סגור תפריט' : 'פתח תפריט'}
      >
        <Menu className="lg:hidden" size={22} />
        <span className="hidden lg:block">{sidebarOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}</span>
      </button>

      <div className="flex-1" />

      {/* Search */}
      <button
        onClick={() => setSearchOpen(true)}
        className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl dark:text-slate-500 text-slate-400 dark:bg-white/[0.04] bg-white/[0.08] dark:hover:bg-white/[0.07] hover:bg-white/[0.12] transition-all duration-150 w-52 text-sm dark:border dark:border-white/[0.06] border border-white/[0.1]"
      >
        <Search size={14} />
        <span className="text-sm">חיפוש...</span>
        <kbd className="mr-auto text-xs dark:bg-white/[0.06] bg-white/[0.1] dark:text-slate-500 text-slate-400 px-1.5 py-0.5 rounded font-mono leading-none dark:border dark:border-white/[0.08] border border-white/[0.1]">⌘K</kbd>
      </button>

      <button
        onClick={() => setSearchOpen(true)}
        aria-label="חיפוש" className="sm:hidden p-2 rounded-lg dark:text-slate-500 text-slate-400 dark:hover:bg-white/[0.06] hover:bg-white/[0.1] transition-colors"
      >
        <Search size={17} />
      </button>

      {/* Theme */}
      <button
        onClick={toggleTheme}
        className="p-2 rounded-lg dark:text-slate-500 text-slate-400 dark:hover:bg-white/[0.06] hover:bg-white/[0.1] transition-colors"
        title={theme === 'dark' ? 'מצב בהיר' : 'מצב כהה'}
      >
        {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
      </button>

      {/* Edit mode */}
      <Button
        variant={editMode ? 'primary' : 'ghost'}
        size="sm"
        onClick={() => setEditMode(!editMode)}
        className="gap-1.5 text-sm"
      >
        {editMode ? (
          <><X size={13} />סיים עריכה</>
        ) : (
          <><Pencil size={13} />עריכה</>
        )}
      </Button>
    </header>
  );
}
