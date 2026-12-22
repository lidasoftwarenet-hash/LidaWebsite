import { create } from 'zustand';

type Theme = 'light' | 'dark';

interface UIStore {
  theme: Theme;
  sidebarOpen: boolean;
  editMode: boolean;
  searchOpen: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setEditMode: (on: boolean) => void;
  setSearchOpen: (open: boolean) => void;
}

function getInitialTheme(): Theme {
  const stored = localStorage.getItem('mit-academy-theme');
  if (stored === 'dark' || stored === 'light') return stored;
  return 'dark';
}

function applyTheme(theme: Theme) {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  localStorage.setItem('mit-academy-theme', theme);
}

const initialTheme = getInitialTheme();
applyTheme(initialTheme);

export const useUIStore = create<UIStore>((set) => ({
  theme: initialTheme,
  sidebarOpen: true,
  editMode: false,
  searchOpen: false,

  toggleTheme() {
    set(state => {
      const next: Theme = state.theme === 'light' ? 'dark' : 'light';
      applyTheme(next);
      return { theme: next };
    });
  },

  setTheme(theme) {
    applyTheme(theme);
    set({ theme });
  },

  setSidebarOpen(open) {
    set({ sidebarOpen: open });
  },

  toggleSidebar() {
    set(state => ({ sidebarOpen: !state.sidebarOpen }));
  },

  setEditMode(on) {
    set({ editMode: on });
  },

  setSearchOpen(open) {
    set({ searchOpen: open });
  },
}));
