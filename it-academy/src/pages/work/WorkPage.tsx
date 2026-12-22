import { useNavigate } from 'react-router-dom';
import {
  Briefcase, Terminal, Server, Users, FileText, Wrench,
  Lock, ArrowRight, BookOpen, Play,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';

interface SimulationCardProps {
  icon: React.ReactNode;
  titleEn: string;
  titleHe: string;
  description: string;
  tags: string[];
  color: string;
  iconBg: string;
  available?: boolean;
  onClick?: () => void;
}

function SimulationCard({ icon, titleEn, titleHe, description, tags, color, iconBg, available, onClick }: SimulationCardProps) {
  const Wrapper = available ? 'button' : 'div';
  return (
    <Wrapper
      onClick={available ? onClick : undefined}
      className={`relative overflow-hidden rounded-2xl bg-white/[0.03] border ${color} p-5 group transition-all duration-200 hover:bg-white/[0.05] text-right w-full ${available ? 'cursor-pointer' : ''}`}
    >
      <div className="shimmer-effect absolute inset-0 pointer-events-none" />

      {!available && (
        <div className="absolute top-4 left-4">
          <span className="inline-flex items-center gap-1 bg-white/[0.06] text-slate-400 text-[10px] font-bold px-2 py-1 rounded-lg border border-white/[0.08] uppercase tracking-wider animate-coming-soon">
            <Lock size={8} />
            בקרוב
          </span>
        </div>
      )}

      {available && (
        <div className="absolute top-4 left-4">
          <span className="inline-flex items-center gap-1 bg-emerald-500/15 text-emerald-400 text-[10px] font-bold px-2 py-1 rounded-lg border border-emerald-500/25 uppercase tracking-wider">
            <Play size={8} />
            זמין
          </span>
        </div>
      )}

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

      <div className="flex flex-wrap gap-1.5">
        {tags.map(tag => (
          <span key={tag} className="text-[10px] font-semibold text-slate-500 dark:bg-white/[0.05] bg-black/5 px-2 py-0.5 rounded-md border border-white/[0.06]">
            {tag}
          </span>
        ))}
      </div>
    </Wrapper>
  );
}

export function WorkPage() {
  const navigate = useNavigate();

  return (
    <div className="page-enter min-h-full dark:bg-[#070b14] bg-slate-50">

      {/* ── Cinematic Hero ────────────────────────────────────────────── */}
      <div className="relative overflow-hidden dark:bg-[#07100e] bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-950 bg-circuit-emerald">
        {/* Ambient glows */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] dark:bg-emerald-600/8 bg-emerald-600/18 rounded-full blur-[90px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] dark:bg-teal-600/6 bg-teal-600/15 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent dark:to-[#070b14] to-slate-50 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6 pt-10 pb-8">
          <div className="inline-flex items-center gap-2 dark:bg-emerald-500/10 bg-emerald-500/15 dark:border-emerald-400/20 border-emerald-400/30 dark:text-emerald-300 text-emerald-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-6 tracking-wide border">
            <Briefcase size={12} />
            WORK · תרגל
          </div>

          <div className="flex items-start justify-between gap-8 mb-8">
            <div className="flex-1 min-w-0">
              <h1 className="text-4xl sm:text-5xl font-black text-white leading-none tracking-tight mb-3">
                Virtual IT
                <span className="dark:text-emerald-400 text-emerald-300 text-glow-emerald"> Simulations</span>
              </h1>
              <p className="dark:text-slate-400 text-slate-300 text-lg max-w-xl">
                סביבות עבודה וירטואליות — תרגל תמיכה טכנית, ניהול משתמשים, ופתרון תקלות בסביבה בטוחה
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-3 dark:bg-emerald-500/10 bg-emerald-500/15 dark:border-emerald-500/20 border-emerald-500/30 dark:text-emerald-300 text-emerald-700 px-5 py-3 rounded-xl border">
            <div className="w-8 h-8 rounded-lg dark:bg-emerald-500/20 bg-emerald-500/30 flex items-center justify-center">
              <Play size={14} />
            </div>
            <div>
              <p className="font-bold text-sm">סימולטור Help Desk זמין!</p>
              <p className="text-xs dark:text-emerald-400/70 text-emerald-600 mt-0.5">16 תרחישים · Nexus Technologies · חוויה אמיתית</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Simulations Grid ──────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-6">
          <h2 className="text-xs font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-widest mb-1">סימולציות</h2>
          <p className="dark:text-slate-300 text-slate-700 font-semibold">6 סביבות תרגול</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
          <SimulationCard
            icon={<FileText size={20} className="text-cyan-400" />}
            titleEn="IT Support Ticket Simulator"
            titleHe="סימולטור Help Desk"
            description="תרגל ניהול כרטיסי תמיכה — שוחח עם עובדים, בצע אבחון עם כלי IT אמיתיים, פתור תקלות וקבל דוח ביצועים."
            tags={['Help Desk', 'AD', 'Intune', 'Entra ID', 'Exchange']}
            color="border-cyan-500/15"
            iconBg="bg-cyan-500/10"
            available
            onClick={() => navigate('/work/helpdesk')}
          />
          <SimulationCard
            icon={<Users size={20} className="text-blue-400" />}
            titleEn="Active Directory Lab"
            titleHe="מעבדת Active Directory"
            description="נהל משתמשים, קבוצות ומדיניות Group Policy בסביבת AD וירטואלית. תרחישים מהחיים האמיתיים של מנהל IT."
            tags={['Active Directory', 'GPO', 'Users', 'Groups']}
            color="border-blue-500/15"
            iconBg="bg-blue-500/10"
          />
          <SimulationCard
            icon={<Server size={20} className="text-violet-400" />}
            titleEn="Network Configuration Lab"
            titleHe="מעבדת רשתות"
            description="הגדרת רשתות, VLAN, DNS, DHCP ופתרון תקלות רשת בסביבה מדומה. תרגל עם ציוד Cisco ו-Ubiquiti."
            tags={['Networking', 'VLAN', 'DNS', 'DHCP', 'Cisco']}
            color="border-violet-500/15"
            iconBg="bg-violet-500/10"
          />
          <SimulationCard
            icon={<Terminal size={20} className="text-emerald-400" />}
            titleEn="PowerShell Automation Lab"
            titleHe="מעבדת PowerShell"
            description="תרגל סקריפטים אמיתיים — ניהול משתמשים, בדיקת שירותים, Intune, ואוטומציה של משימות IT חוזרות."
            tags={['PowerShell', 'Automation', 'Scripting', 'Intune']}
            color="border-emerald-500/15"
            iconBg="bg-emerald-500/10"
          />
          <SimulationCard
            icon={<Wrench size={20} className="text-amber-400" />}
            titleEn="Windows Troubleshooting Lab"
            titleHe="מעבדת פתרון תקלות Windows"
            description="תרחישי תקלות Windows אמיתיים — boot issues, driver problems, performance, registry. פתור צעד אחר צעד."
            tags={['Windows', 'Troubleshooting', 'Registry', 'Boot']}
            color="border-amber-500/15"
            iconBg="bg-amber-500/10"
          />
          <SimulationCard
            icon={<Briefcase size={20} className="text-rose-400" />}
            titleEn="Full Help Desk Simulation"
            titleHe="סימולציית Help Desk מלאה"
            description="יום עבודה שלם כטכנאי IT — שיחות, כרטיסים, escalation, וניהול ציפיות לקוח. מציאות ב-100%."
            tags={['Help Desk', 'Full Day', 'Customer Service', 'Escalation']}
            color="border-rose-500/15"
            iconBg="bg-rose-500/10"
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
