import {
  Cpu, Monitor, Network, Users, CloudCog, Grid3x3,
  Smartphone, ShieldCheck, Terminal, ClipboardList,
  BookOpen, Home, Search, Settings, ChevronLeft,
  ChevronRight, ChevronDown, ChevronUp, Plus, Pencil,
  Trash2, GripVertical, ExternalLink, Copy, Check,
  Bookmark, BookmarkCheck, Moon, Sun, Menu, X,
  PlayCircle, FileText, Sparkles, Dumbbell, HelpCircle,
  StickyNote, Download, Upload, AlertCircle, Info,
  BarChart3, Layers, ArrowRight, PanelLeftClose, PanelLeftOpen,
  Apple,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Cpu, Monitor, Network, Users, CloudCog, Grid3x3,
  Smartphone, ShieldCheck, Terminal, ClipboardList,
  BookOpen, Home, Search, Settings, ChevronLeft,
  ChevronRight, ChevronDown, ChevronUp, Plus, Pencil,
  Trash2, GripVertical, ExternalLink, Copy, Check,
  Bookmark, BookmarkCheck, Moon, Sun, Menu, X,
  PlayCircle, FileText, Sparkles, Dumbbell, HelpCircle,
  StickyNote, Download, Upload, AlertCircle, Info,
  BarChart3, Layers, ArrowRight, PanelLeftClose, PanelLeftOpen,
  Apple,
};

interface IconProps {
  name: string;
  className?: string;
  size?: number;
}

export function Icon({ name, className, size = 20 }: IconProps) {
  const Component = ICON_MAP[name] ?? BookOpen;
  return <Component size={size} className={className} />;
}

export const CHAPTER_ICON_OPTIONS = [
  'Cpu', 'Monitor', 'Network', 'Users', 'CloudCog', 'Grid3x3',
  'Smartphone', 'ShieldCheck', 'Terminal', 'ClipboardList',
  'BookOpen', 'Layers', 'Settings', 'BarChart3', 'Apple',
];
