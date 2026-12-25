import { useRef, useState, useEffect, useCallback } from 'react';
import {
  Play, Pause, Volume2, RotateCcw, ExternalLink,
  Mic, Headphones,
} from 'lucide-react';
import type { AudioResource } from '../../types/curriculum';
import { getAudioBlob } from '../../lib/mediaStorage';
import {
  useMediaStore,
  getSavedPosition,
  savePosition,
  clearPosition,
} from '../../store/mediaStore';

interface AudioPlayerProps {
  audio: AudioResource;
  lessonId: string;
  lessonTitle: string;
  chapterId: string;
  chapterTitleHe: string;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function AudioPlayer({ audio, lessonId, lessonTitle, chapterId, chapterTitleHe }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const positionSaveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasSavedPosition, setHasSavedPosition] = useState(false);

  const { playbackSpeed, setPlaybackSpeed, currentlyPlayingId, setCurrentlyPlaying, addRecentlyPlayed, updateRecentPosition } = useMediaStore();

  const isActive = currentlyPlayingId === audio.id;

  // Load audio source on mount or audio change
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    setIsLoading(false);
    setLoadError(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    const saved = getSavedPosition(audio.id);
    setHasSavedPosition(saved > 0);

    if (audio.sourceType === 'external-url') {
      if (audio.url) {
        el.src = audio.url;
      } else {
        setLoadError('קישור חסר — לא ניתן לנגן');
      }
    } else if (audio.sourceType === 'local-file') {
      if (!audio.fileKey) {
        setLoadError('מפתח קובץ חסר');
        return;
      }
      setIsLoading(true);
      getAudioBlob(audio.fileKey).then(blob => {
        if (!blob) {
          setLoadError('הקובץ לא נמצא — ייתכן שנמחק מהדפדפן');
          setIsLoading(false);
          return;
        }
        const url = URL.createObjectURL(blob);
        blobUrlRef.current = url;
        el.src = url;
        setIsLoading(false);
      }).catch(() => {
        setLoadError('שגיאה בטעינת הקובץ');
        setIsLoading(false);
      });
    }

    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      el.pause();
      el.src = '';
    };
  }, [audio.id, audio.sourceType, audio.url, audio.fileKey]);

  // Pause when another audio becomes active
  useEffect(() => {
    if (!isActive && isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [isActive, isPlaying]);

  // Apply playback speed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  // Save position every 5 seconds while playing
  useEffect(() => {
    if (!isPlaying) {
      if (positionSaveRef.current) {
        clearInterval(positionSaveRef.current);
        positionSaveRef.current = null;
      }
      return;
    }
    positionSaveRef.current = setInterval(() => {
      const time = audioRef.current?.currentTime ?? 0;
      if (time > 0) {
        savePosition(audio.id, time);
        updateRecentPosition(audio.id, time);
      }
    }, 5000);
    return () => {
      if (positionSaveRef.current) clearInterval(positionSaveRef.current);
    };
  }, [isPlaying, audio.id, updateRecentPosition]);

  const handleLoadedMetadata = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    setDuration(el.duration);
    const saved = getSavedPosition(audio.id);
    if (saved > 0 && saved < el.duration) {
      el.currentTime = saved;
      setCurrentTime(saved);
      setHasSavedPosition(true);
    }
  }, [audio.id]);

  const handleTimeUpdate = useCallback(() => {
    setCurrentTime(audioRef.current?.currentTime ?? 0);
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    clearPosition(audio.id);
    setHasSavedPosition(false);
    if (audioRef.current) audioRef.current.currentTime = 0;
  }, [audio.id]);

  const handleError = useCallback(() => {
    setLoadError('שגיאה בטעינת השמע — בדוק את הקישור');
    setIsLoading(false);
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    const el = audioRef.current;
    if (!el || loadError) return;

    if (isPlaying) {
      el.pause();
      savePosition(audio.id, el.currentTime);
      setCurrentlyPlaying(null);
      setIsPlaying(false);
    } else {
      setCurrentlyPlaying(audio.id);
      el.play().then(() => {
        setIsPlaying(true);
        addRecentlyPlayed({
          audioId: audio.id,
          lessonId,
          lessonTitle,
          chapterId,
          chapterTitleHe,
          audioTitle: audio.title,
          positionSeconds: el.currentTime,
        });
      }).catch(() => {
        setLoadError('לא ניתן להפעיל את השמע');
        setCurrentlyPlaying(null);
      });
    }
  }, [isPlaying, audio, lessonId, lessonTitle, chapterId, chapterTitleHe, loadError, addRecentlyPlayed, setCurrentlyPlaying]);

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
    setCurrentTime(time);
    savePosition(audio.id, time);
  }, [audio.id]);

  const handleRestart = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      clearPosition(audio.id);
      setHasSavedPosition(false);
    }
  }, [audio.id]);

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const languageLabel: Record<string, string> = { he: 'עברית', en: 'English', mixed: 'עברית/English' };

  return (
    <div className="bg-white/[0.02] border border-white/[0.08] rounded-2xl overflow-hidden">
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        onError={handleError}
        preload="metadata"
      />

      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-white/[0.06]">
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
            isPlaying ? 'bg-teal-500/20 animate-pulse' : 'bg-white/[0.06]'
          }`}>
            {audio.isNotebookLM ? (
              <Mic size={18} className={isPlaying ? 'text-teal-400' : 'text-slate-400'} />
            ) : (
              <Headphones size={18} className={isPlaying ? 'text-teal-400' : 'text-slate-400'} />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-white text-sm leading-tight truncate">{audio.title}</h3>
            {audio.description && (
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{audio.description}</p>
            )}
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              {audio.isNotebookLM && (
                <span className="text-[10px] font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded-full">
                  NotebookLM
                </span>
              )}
              {audio.language && (
                <span className="text-[10px] text-slate-500 bg-white/[0.04] border border-white/[0.06] px-2 py-0.5 rounded-full">
                  {languageLabel[audio.language] ?? audio.language}
                </span>
              )}
              {audio.sourceType === 'local-file' && (
                <span className="text-[10px] text-slate-500 bg-white/[0.04] border border-white/[0.06] px-2 py-0.5 rounded-full">
                  קובץ מקומי
                </span>
              )}
              {hasSavedPosition && !isPlaying && (
                <span className="text-[10px] text-amber-500/70">
                  ממשיך מ-{formatTime(getSavedPosition(audio.id))}
                </span>
              )}
            </div>
          </div>
          {audio.sourceType === 'external-url' && audio.url && (
            <a
              href={audio.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/[0.06] transition-colors flex-shrink-0"
              title="פתח קישור חיצוני"
            >
              <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="px-4 py-3">
        {/* Error state */}
        {loadError && (
          <div className="flex items-center gap-2 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2 mb-3">
            <Volume2 size={14} />
            {loadError}
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="text-xs text-slate-500 text-center py-2">טוען שמע...</div>
        )}

        {/* Seek bar */}
        <div className="relative py-3">
          <div className="relative h-1.5 bg-white/[0.08] rounded-full mb-1 overflow-hidden">
            <div
              className="absolute inset-y-0 right-0 bg-teal-500 rounded-full transition-all duration-100"
              style={{ width: `${progressPercent}%`, right: 'unset', left: 0 }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration || 0}
            value={currentTime}
            onChange={handleSeek}
            disabled={!duration || !!loadError}
            dir="ltr" aria-label="מיקום בהקלטה" className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
          />
        </div>

        {/* Time + controls row */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            disabled={isLoading || !!loadError}
            className="w-9 h-9 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/25 text-teal-400 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>

          {/* Restart */}
          <button
            onClick={handleRestart}
            disabled={!duration || !!loadError}
            className="w-7 h-7 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/[0.06] flex items-center justify-center transition-colors disabled:opacity-30 flex-shrink-0"
            title="חזור להתחלה"
          >
            <RotateCcw size={13} />
          </button>

          {/* Time display */}
          <span className="text-xs font-mono text-slate-400 flex-1 ltr text-left">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          {/* Speed selector */}
          <div className="flex flex-wrap items-center gap-0.5">
            {SPEED_OPTIONS.map(speed => (
              <button
                key={speed}
                onClick={() => setPlaybackSpeed(speed)}
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded transition-colors ${
                  playbackSpeed === speed
                    ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                    : 'text-slate-600 hover:text-slate-400'
                }`}
              >
                {speed}×
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
