import { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';
import { useProgressionStore } from '../../store/progressionStore';
import { playXPGainSound } from '../../lib/sounds';

export function XPGainToast() {
  const pendingXPGain = useProgressionStore(s => s.pendingXPGain);
  const dismissXPGain = useProgressionStore(s => s.dismissXPGain);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!pendingXPGain) {
      setLeaving(false);
      return;
    }
    playXPGainSound();
    setLeaving(false);
    const leaveTimer = setTimeout(() => setLeaving(true), 2200);
    const removeTimer = setTimeout(() => dismissXPGain(), 2500);
    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(removeTimer);
    };
  }, [pendingXPGain, dismissXPGain]);

  if (!pendingXPGain) return null;

  return (
    <div
      className={`fixed bottom-6 left-6 z-50 flex items-center gap-2.5 bg-[#0d1424] border border-cyan-500/30 rounded-xl px-4 py-2.5 shadow-xl shadow-black/40
        ${leaving ? 'animate-xp-toast-out' : 'animate-xp-toast-in'}`}
    >
      <div className="w-7 h-7 rounded-lg bg-cyan-500/15 flex items-center justify-center flex-shrink-0">
        <Zap size={14} className="text-cyan-400" />
      </div>
      <div>
        <span className="text-cyan-400 font-black text-sm">+{pendingXPGain.amount} XP</span>
        <p className="text-slate-400 text-xs leading-tight">{pendingXPGain.labelHe}</p>
      </div>
    </div>
  );
}
