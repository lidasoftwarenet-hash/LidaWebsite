import { useState, useEffect, useRef } from 'react';
import { Play, Pause, Heart, MoreHorizontal, Pencil, Trash2, ListPlus } from 'lucide-react';
import { useRadioStore } from '../../store/radioStore';
import { getAudioBlob } from '../../lib/mediaStorage';
import { getCategoryMeta } from '../../types/radio';
import { getCachedCoverUrl, setCachedCoverUrl } from '../../lib/coverCache';
import type { RadioTrack, RadioPlaylist } from '../../types/radio';

function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds <= 0) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface TrackCardProps {
  track: RadioTrack;
  playlists: RadioPlaylist[];
  onEdit: (trackId: string) => void;
  onDelete: (trackId: string) => void;
  contextIds: string[];
}

export function TrackCard({ track, playlists, onEdit, onDelete, contextIds }: TrackCardProps) {
  const { currentTrackId, playTrack, toggleFavorite, addToPlaylist } = useRadioStore();
  const isActive = currentTrackId === track.id;
  const categoryMeta = getCategoryMeta(track.category);

  const [coverUrl, setCoverUrl] = useState<string | null>(
    track.coverKey ? (getCachedCoverUrl(track.coverKey) ?? null) : null
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPlaylistPicker, setShowPlaylistPicker] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!track.coverKey || getCachedCoverUrl(track.coverKey)) return;
    getAudioBlob(track.coverKey).then(blob => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        setCachedCoverUrl(track.coverKey!, url);
        setCoverUrl(url);
      }
    });
  }, [track.coverKey]);

  useEffect(() => {
    if (!menuOpen && !showPlaylistPicker) return;
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setShowPlaylistPicker(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen, showPlaylistPicker]);

  function handlePlay(e: React.MouseEvent) {
    e.stopPropagation();
    playTrack(track.id, contextIds);
  }

  return (
    <div
      className={`group relative bg-white/[0.03] hover:bg-white/[0.06] border rounded-2xl overflow-hidden transition-all duration-200 ${
        isActive ? 'border-teal-500/30 bg-teal-500/[0.04]' : 'border-white/[0.07] hover:border-white/[0.12]'
      }`}
    >
      {/* Cover art */}
      <div className="relative aspect-square overflow-hidden">
        {coverUrl ? (
          <img src={coverUrl} alt={track.title} className="w-full h-full object-cover" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${categoryMeta.gradient} flex items-center justify-center`}>
            <span className="text-white/80 text-4xl font-black select-none">
              {track.title.slice(0, 2).toUpperCase()}
            </span>
          </div>
        )}

        {/* Play overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            aria-label={track.title}
            onClick={handlePlay}
            className="w-12 h-12 rounded-full bg-white shadow-xl flex items-center justify-center translate-y-2 group-hover:translate-y-0 transition-transform duration-200 hover:scale-105 active:scale-95"
          >
            {isActive
              ? <Pause size={20} className="text-slate-900" />
              : <Play size={20} className="text-slate-900 translate-x-px" />
            }
          </button>
        </div>

        {/* Favorite button */}
        <button
          onClick={(e) => { e.stopPropagation(); toggleFavorite(track.id); }}
          className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <Heart
            size={13}
            className={track.isFavorite ? 'text-rose-400 fill-rose-400' : 'text-white/70'}
          />
        </button>

        {/* Now playing bars */}
        {isActive && (
          <div className="absolute bottom-2 left-2 flex items-end gap-0.5">
            <div className="w-0.5 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-0.5 h-3.5 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '160ms' }} />
            <div className="w-0.5 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '320ms' }} />
          </div>
        )}
      </div>

      {/* Info row */}
      <div className="p-3">
        <h3 className="text-sm font-semibold text-white truncate mb-1 leading-snug">{track.title}</h3>
        {track.description && (
          <p className="text-xs text-slate-500 line-clamp-2 mb-1.5 leading-snug">{track.description}</p>
        )}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${categoryMeta.bgColor} ${categoryMeta.textColor} border ${categoryMeta.borderColor} truncate`}>
              {categoryMeta.labelHe}
            </span>
            {track.durationSeconds && track.durationSeconds > 0 && (
              <span className="text-[10px] text-slate-600 font-mono flex-shrink-0">
                {formatDuration(track.durationSeconds)}
              </span>
            )}
          </div>

          {/* Three-dot menu */}
          <div className="relative flex-shrink-0" ref={menuRef}>
            <button
              onClick={(e) => { e.stopPropagation(); setMenuOpen(v => !v); setShowPlaylistPicker(false); }}
              className="p-1 text-slate-600 hover:text-slate-300 rounded transition-colors"
            >
              <MoreHorizontal size={15} />
            </button>

            {menuOpen && !showPlaylistPicker && (
              <div className="absolute left-0 bottom-full max-h-48 overflow-y-auto bg-[#111827] border border-white/[0.1] rounded-xl shadow-2xl p-1 z-50 w-40 max-w-[calc(100vw-5rem)]">
                <button
                  onClick={(e) => { e.stopPropagation(); setShowPlaylistPicker(true); setMenuOpen(false); }}
                  className="w-full text-right text-xs text-slate-300 hover:text-white hover:bg-white/[0.06] px-3 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <ListPlus size={12} />
                  הוסף לפלייליסט
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onEdit(track.id); setMenuOpen(false); }}
                  className="w-full text-right text-xs text-slate-300 hover:text-white hover:bg-white/[0.06] px-3 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <Pencil size={12} />
                  עריכה
                </button>
                <div className="h-px bg-white/[0.07] my-1" />
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(track.id); setMenuOpen(false); }}
                  className="w-full text-right text-xs text-rose-400 hover:bg-rose-500/10 px-3 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={12} />
                  מחיקה
                </button>
              </div>
            )}

            {showPlaylistPicker && (
              <div className="absolute left-0 bottom-full max-h-48 overflow-y-auto bg-[#111827] border border-white/[0.1] rounded-xl shadow-2xl p-1 z-50 w-44 max-w-[calc(100vw-5rem)]">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 py-1.5">
                  הוסף לפלייליסט
                </p>
                {playlists.length === 0 && (
                  <p className="text-xs text-slate-600 px-3 py-2">אין פלייליסטים עדיין</p>
                )}
                {playlists.map(pl => (
                  <button
                    key={pl.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      addToPlaylist(pl.id, track.id);
                      setShowPlaylistPicker(false);
                    }}
                    className="w-full text-right text-xs text-slate-300 hover:text-white hover:bg-white/[0.06] px-3 py-2 rounded-lg transition-colors truncate"
                  >
                    {pl.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
