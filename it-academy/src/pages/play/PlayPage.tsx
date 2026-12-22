import { useNavigate } from 'react-router-dom';
import {
  Gamepad2, Zap, Trophy, Users, Shield, Clock,
  Lock, ArrowRight, BookOpen, Play, Layers, Swords,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';

interface GameModeCardProps {
  icon: React.ReactNode;
  titleEn: string;
  titleHe: string;
  description: string;
  difficulty: 'קל' | 'בינוני' | 'קשה';
  category: string;
  color: string;
  iconBg: string;
  onPlay?: () => void;
}

function GameModeCard({ icon, titleEn, titleHe, description, difficulty, category, color, iconBg, onPlay }: GameModeCardProps) {
  const difficultyColor =
    difficulty === 'קל' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
    difficulty === 'בינוני' ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' :
    'text-rose-400 bg-rose-500/10 border-rose-500/20';

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-white/[0.03] border ${color} p-5 group transition-all duration-200 hover:bg-white/[0.05] ${onPlay ? 'cursor-pointer' : ''}`}>
      <div className="shimmer-effect absolute inset-0 pointer-events-none" />

      {/* Lock or Active badge */}
      <div className="absolute top-4 left-4">
        {onPlay ? (
          <span className="inline-flex items-center gap-1 bg-yellow-500/15 text-yellow-400 text-[10px] font-bold px-2 py-1 rounded-lg border border-yellow-500/25 uppercase tracking-wider">
            <Play size={8} />
            זמין עכשיו
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 bg-white/[0.06] text-slate-400 text-[10px] font-bold px-2 py-1 rounded-lg border border-white/[0.08] uppercase tracking-wider animate-coming-soon">
            <Lock size={8} />
            בקרוב
          </span>
        )}
      </div>

      <div className="flex items-start gap-4 mb-4 mt-6">
        <div className={`w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0`}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-white text-base leading-tight truncate">{titleHe}</h3>
          <p className="text-slate-500 text-xs font-mono mt-0.5 ltr text-left">{titleEn}</p>
        </div>
      </div>

      <p className="text-slate-400 text-sm leading-relaxed mb-4">{description}</p>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${difficultyColor}`}>
            {difficulty}
          </span>
          <span className="text-xs text-slate-600 font-medium">{category}</span>
        </div>
        {onPlay && (
          <button
            onClick={onPlay}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-yellow-500/15 hover:bg-yellow-500/25 border border-yellow-500/25 text-yellow-400 text-xs font-bold rounded-xl transition-colors"
          >
            <Play size={11} />
            שחק
          </button>
        )}
      </div>
    </div>
  );
}

export function PlayPage() {
  const navigate = useNavigate();

  return (
    <div className="page-enter min-h-full dark:bg-[#070b14] bg-slate-50">

      {/* ── Cinematic Hero ────────────────────────────────────────────── */}
      <div className="relative overflow-hidden dark:bg-[#07080f] bg-gradient-to-br from-slate-900 via-violet-950 to-purple-950 bg-circuit-violet">
        {/* Ambient glows */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] dark:bg-violet-600/8 bg-violet-600/20 rounded-full blur-[90px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] dark:bg-purple-600/6 bg-purple-600/15 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent dark:to-[#070b14] to-slate-50 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6 pt-10 pb-8">
          <div className="inline-flex items-center gap-2 dark:bg-violet-500/10 bg-violet-500/15 dark:border-violet-400/20 border-violet-400/30 dark:text-violet-300 text-violet-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-6 tracking-wide border">
            <Gamepad2 size={12} />
            PLAY · שחק
          </div>

          <div className="flex items-start justify-between gap-8 mb-8">
            <div className="flex-1 min-w-0">
              <h1 className="text-4xl sm:text-5xl font-black text-white leading-none tracking-tight mb-3">
                Gamified
                <span className="dark:text-violet-400 text-violet-300 text-glow-violet"> Challenges</span>
              </h1>
              <p className="dark:text-slate-400 text-slate-300 text-lg max-w-xl">
                אתגרי IT גיימיפיקציה — בדוק את הידע שלך במשחקי תרחישים ואתגרים יומיים
              </p>
            </div>
          </div>

          {/* Status banner */}
          <div className="inline-flex items-center gap-3 dark:bg-yellow-500/8 bg-yellow-500/10 dark:border-yellow-500/15 border-yellow-500/25 dark:text-yellow-300 text-yellow-700 px-5 py-3 rounded-xl border">
            <div className="w-8 h-8 rounded-lg dark:bg-yellow-500/15 bg-yellow-500/20 flex items-center justify-center">
              <Play size={14} />
            </div>
            <div>
              <p className="font-bold text-sm">Troubleshooting Challenge פעיל — 22 תרחישים</p>
              <p className="text-xs dark:text-yellow-400/70 text-yellow-600 mt-0.5">מצבי משחק נוספים בפיתוח ויפתחו בקרוב</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Game Modes Grid ───────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-6">
          <h2 className="text-xs font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-widest mb-1">מצבי משחק</h2>
          <p className="dark:text-slate-300 text-slate-700 font-semibold">6 מצבי משחק בפיתוח</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
          <GameModeCard
            icon={<Zap size={20} className="text-yellow-400" />}
            titleEn="Troubleshooting Challenge"
            titleHe="אתגר איתור תקלות"
            description="תרחישי תקלות אמיתיים — רשת, חומרה, Windows, AD, Entra ID, אבטחה ועוד. זהה ופתור את הבעיה."
            difficulty="בינוני"
            category="Network · Hardware · OS · Cloud"
            color="border-yellow-500/15"
            iconBg="bg-yellow-500/10"
            onPlay={() => navigate('/play/troubleshooting')}
          />
          <GameModeCard
            icon={<Clock size={20} className="text-cyan-400" />}
            titleEn="Daily IT Puzzle"
            titleHe="אתגר יומי"
            description="אתגר חדש בכל יום — שאלות מהירות, תרחישים קצרים, ומצב ספרינט למי שרוצה להתאמן מדי יום."
            difficulty="קל"
            category="Daily · Mixed Topics"
            color="border-cyan-500/15"
            iconBg="bg-cyan-500/10"
            onPlay={() => navigate('/play/challenge')}
          />
          <GameModeCard
            icon={<Layers size={20} className="text-teal-400" />}
            titleEn="Flashcards"
            titleHe="כרטיסיות למידה"
            description="חזרה חכמה עם Spaced Repetition — Again / Hard / Good / Easy. תרגול לפי פרק או נושאים מעורבים."
            difficulty="קל"
            category="Spaced Repetition · Memory"
            color="border-teal-500/15"
            iconBg="bg-teal-500/10"
            onPlay={() => navigate('/play/flashcards')}
          />
          <GameModeCard
            icon={<Shield size={20} className="text-rose-400" />}
            titleEn="Security Incident"
            titleHe="תרחיש אבטחה"
            description="הגב לאירוע אבטחה בזמן אמת — phishing, ransomware, unauthorized access. קבל ניקוד על מהירות ודיוק."
            difficulty="קשה"
            category="Security · Incident Response"
            color="border-rose-500/15"
            iconBg="bg-rose-500/10"
          />
          <GameModeCard
            icon={<Swords size={20} className="text-orange-400" />}
            titleEn="IT Knowledge Battle"
            titleHe="זירת הקרב"
            description="Speed Battle, Survival, Expert ו-Practice — ענה על שאלות IT מאתגרות, בנה קומבו ושבור שיאים אישיים."
            difficulty="קשה"
            category="Speed · Survival · Expert"
            color="border-orange-500/15"
            iconBg="bg-orange-500/10"
            onPlay={() => navigate('/play/battle')}
          />
          <GameModeCard
            icon={<Users size={20} className="text-blue-400" />}
            titleEn="Team Competition"
            titleHe="תחרות צוות"
            description="התחרה מול אחרים בזמן אמת — מי פותר ראשון? לידרבורד חי עם דירוג שבועי."
            difficulty="קשה"
            category="Multiplayer · Leaderboard"
            color="border-blue-500/15"
            iconBg="bg-blue-500/10"
          />
          <GameModeCard
            icon={<Trophy size={20} className="text-amber-400" />}
            titleEn="Certification Quiz"
            titleHe="חידון הסמכה"
            description="תרגול לבחינות CompTIA A+, Network+, Security+ ו-Microsoft MS-900, AZ-900. שאלות בסגנון בחינה אמיתית."
            difficulty="בינוני"
            category="CompTIA · Microsoft Certs"
            color="border-amber-500/15"
            iconBg="bg-amber-500/10"
          />
        </div>

        {/* Back to Learn */}
        <div className="flex justify-center">
          <Button variant="ghost" onClick={() => navigate('/')} className="gap-2">
            <BookOpen size={15} />
            חזור לתוכנית הלימודים
            <ArrowRight size={15} />
          </Button>
        </div>
      </div>
    </div>
  );
}
