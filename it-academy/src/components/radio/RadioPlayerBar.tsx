import { useRef, useState, useEffect, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Shuffle, Heart, X } from 'lucide-react';
import { useRadioStore } from '../../store/radioStore';
import { useMediaStore, getSavedPosition, savePosition, clearPosition } from '../../store/mediaStore';
import { getAudioBlob } from '../../lib/mediaStorage';
import { getCategoryMeta } from '../../types/radio';
import { getCachedCoverUrl, setCachedCoverUrl } from '../../lib/coverCache';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function RadioPlayerBar() {
  const { currentTrackId, tracks, shuffle, toggleFavorite, playNext, playPrev, stopPlayback, toggleShuffle } = useRadioStore();
  const { setCurrentlyPlaying } = useMediaStore();

  const audioRef = useRef<HTMLAudioElement>(null);
  const blobUrlRef = useRef<string | null>(null);
  const tracksRef = useRef(tracks);
  useEffect(() => { tracksRef.current = tracks; }, [tracks]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  const track = tracks.find(t => t.id === currentTrackId) ?? null;
  const categoryMeta = track ? getCategoryMeta(track.category) : null;

  // Load audio when track changes
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    el.pause();
    el.src = '';
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setCoverUrl(null);

    if (!currentTrackId) return;

    const foundTrack = tracksRef.current.find(t => t.id === currentTrackId);
    if (!foundTrack) return;

    // Load cover
    if (foundTrack.coverKey) {
      const cached = getCachedCoverUrl(foundTrack.coverKey);
      if (cached) {
        setCoverUrl(cached);
      } else {
        getAudioBlob(foundTrack.coverKey).then(blob => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            setCachedCoverUrl(foundTrack.coverKey!, url);
            setCoverUrl(url);
          }
        });
      }
    }

    setIsLoading(true);
    let cancelled = false;

    getAudioBlob(foundTrack.fileKey).then(blob => {
      if (cancelled || !blob) {
        if (!cancelled) setIsLoading(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;
      el.src = url;
      el.playbackRate = speed;
      setIsLoading(false);

      const saved = getSavedPosition(`radio:${currentTrackId}`);
      if (saved > 0) {
        el.currentTime = saved;
      }

      return el.play();
    }).then(() => {
      if (!cancelled) {
        setIsPlaying(true);
        setCurrentlyPlaying(null);
      }
    }).catch(() => {
      if (!cancelled) setIsPlaying(false);
    });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrackId]);

  // Apply speed change without reloading
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);

  // Pause radio when a lesson audio starts
  useEffect(() => {
    return useMediaStore.subscribe(state => {
      if (state.currentlyPlayingId && isPlaying && audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    });
  }, [isPlaying]);

  // Save position periodically
  useEffect(() => {
    if (!isPlaying || !currentTrackId) return;
    const id = setInterval(() => {
      const time = audioRef.current?.currentTime ?? 0;
      if (time > 0) savePosition(`radio:${currentTrackId}`, time);
    }, 5000);
    return () => clearInterval(id);
  }, [isPlaying, currentTrackId]);

  const togglePlay = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  }, [isPlaying]);

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    if (audioRef.current) audioRef.current.currentTime = time;
    setCurrentTime(time);
    if (currentTrackId) savePosition(`radio:${currentTrackId}`, time);
  }, [currentTrackId]);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    if (currentTrackId) clearPosition(`radio:${currentTrackId}`);
    playNext();
  }, [currentTrackId, playNext]);

  const handleClose = useCallback(() => {
    const el = audioRef.current;
    if (el) { el.pause(); el.src = ''; }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    setIsPlaying(false);
    stopPlayback();
  }, [stopPlayback]);

  if (!track || !categoryMeta) return null;

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="radio-bar flex-shrink-0 border-t border-white/[0.07] bg-[#07090f]/95 backdrop-blur-xl">
      <audio
        ref={audioRef}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => {
          const el = audioRef.current;
          if (!el) return;
          setDuration(el.duration);
          const saved = getSavedPosition(`radio:${currentTrackId}`);
          if (saved > 0 && saved < el.duration) {
            el.currentTime = saved;
            setCurrentTime(saved);
          }
        }}
        onEnded={handleEnded}
      />

      {/* Seek bar — full width at top */}
      <div className="relative h-[3px] bg-white/[0.06] cursor-pointer group">
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-teal-500 to-cyan-500 transition-none"
          style={{ width: `${progress}%` }}
        />
        <input
          dir="ltr" aria-label="מיקום ברצועה" type="range"
          min={0}
          max={duration || 0}
          value={currentTime}
          onChange={handleSeek}
          disabled={!duration}
          className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-full opacity-0 cursor-pointer"
          style={{ height: '100%' }}
        />
      </div>

      <div className="flex items-center gap-3 px-4 py-2.5">

        {/* Cover + Track info */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="relative flex-shrink-0">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={track.title}
                className={`w-10 h-10 rounded-lg object-cover ${isPlaying ? 'ring-2 ring-teal-500/50' : ''}`}
              />
            ) : (
              <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${categoryMeta.gradient} flex items-center justify-center ${isPlaying ? 'ring-2 ring-teal-500/50' : ''}`}>
                <span className="text-white text-xs font-black">
                  {track.title.slice(0, 2).toUpperCase()}
                </span>
              </div>
            )}
            {isPlaying && (
              <div className="absolute -bottom-0.5 -right-0.5 flex items-end gap-px">
                <div className="w-0.5 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-0.5 h-3 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-0.5 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{track.title}</p>
            <p className={`text-[11px] font-medium truncate ${categoryMeta.textColor}`}>{categoryMeta.labelHe}</p>
          </div>
          <select aria-label="מהירות השמעה" className="md:hidden mr-auto rounded-lg bg-slate-800 text-white px-1" dir="ltr" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
            {SPEED_OPTIONS.map(rate => <option key={rate} value={rate}>{rate}×</option>)}
          </select>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={playPrev}
            className="p-2 text-slate-500 hover:text-white transition-colors"
            title="הקודם"
          >
            <SkipBack size={17} />
          </button>
          <button
            onClick={togglePlay}
            disabled={isLoading}
            className="w-9 h-9 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 shadow-lg shadow-black/30"
          >
            {isPlaying
              ? <Pause size={16} className="text-slate-900" />
              : <Play size={16} className="text-slate-900 translate-x-px" />
            }
          </button>
          <button
            onClick={playNext}
            className="p-2 text-slate-500 hover:text-white transition-colors"
            title="הבא"
          >
            <SkipForward size={17} />
          </button>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Time */}
          <span className="text-[11px] font-mono text-slate-600 w-20 text-center hidden sm:block">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          {/* Speed */}
          <div className="hidden md:flex items-center gap-0.5 mr-1">
            {SPEED_OPTIONS.map(s => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded transition-colors ${
                  speed === s
                    ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                    : 'text-slate-600 hover:text-slate-400'
                }`}
              >
                {s}×
              </button>
            ))}
          </div>

          {/* Shuffle */}
          <button
            onClick={toggleShuffle}
            className={`p-1.5 rounded-lg transition-colors ${shuffle ? 'text-teal-400' : 'text-slate-600 hover:text-slate-400'}`}
            title={shuffle ? 'ביטול ערבוב' : 'ערבוב'}
          >
            <Shuffle size={15} />
          </button>

          {/* Favorite */}
          <button
            onClick={() => toggleFavorite(track.id)}
            className={`p-1.5 rounded-lg transition-colors ${track.isFavorite ? 'text-rose-400' : 'text-slate-600 hover:text-slate-400'}`}
            title={track.isFavorite ? 'הסר מהמועדפים' : 'הוסף למועדפים'}
          >
            <Heart size={15} className={track.isFavorite ? 'fill-rose-400' : ''} />
          </button>

          {/* Close */}
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-400 transition-colors"
            title="עצור"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
