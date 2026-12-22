import type { Chapter, Curriculum, Lesson } from '../types/curriculum';
import baseCurriculumJson from '../../curriculum-v3-chapter1-complete.json';
import chapters2To4Json from '../../chapters2-4-only-import.json';
import chapters5To7Json from '../../chapters5-7-only-import.json';
import chapters8To10Json from '../../chapters8-10-only-import.json';
import macosCurriculumJson from '../../chapter11-macos-only-import.json';
import storageUpdatesJson from '../../curriculum-v3-import-storage.json';

const LEGACY_INITIAL_CHAPTERS: Chapter[] = [
  {
    id: 'modern-hardware',
    order: 1,
    titleHe: 'חומרה מודרנית',
    titleEn: 'Modern Hardware',
    icon: 'Cpu',
    subchapters: [],
  },
  {
    id: 'windows-troubleshooting',
    order: 2,
    titleHe: 'Windows 11 ואבחון תקלות',
    titleEn: 'Windows Troubleshooting',
    icon: 'Monitor',
    subchapters: [],
  },
  {
    id: 'networking',
    order: 3,
    titleHe: 'תקשורת ורשתות',
    titleEn: 'Networking',
    icon: 'Network',
    subchapters: [],
  },
  {
    id: 'active-directory',
    order: 4,
    titleHe: 'Active Directory ו-GPO',
    titleEn: 'Active Directory & GPO',
    icon: 'Users',
    subchapters: [],
  },
  {
    id: 'entra-id',
    order: 5,
    titleHe: 'Microsoft Entra ID',
    titleEn: 'Microsoft Entra ID',
    icon: 'CloudCog',
    subchapters: [],
  },
  {
    id: 'microsoft-365',
    order: 6,
    titleHe: 'Microsoft 365',
    titleEn: 'Microsoft 365',
    icon: 'Grid3x3',
    subchapters: [],
  },
  {
    id: 'intune-autopilot',
    order: 7,
    titleHe: 'Microsoft Intune ו-Windows Autopilot',
    titleEn: 'Microsoft Intune & Windows Autopilot',
    icon: 'Smartphone',
    subchapters: [],
  },
  {
    id: 'endpoint-security',
    order: 8,
    titleHe: 'אבטחת תחנות קצה',
    titleEn: 'Endpoint Security',
    icon: 'ShieldCheck',
    subchapters: [],
  },
  {
    id: 'rmm-powershell',
    order: 9,
    titleHe: 'כלי עבודה ואוטומציה',
    titleEn: 'RMM & PowerShell',
    icon: 'Terminal',
    subchapters: [],
  },
  {
    id: 'practical-scenarios',
    order: 10,
    titleHe: 'תרגול מסכם',
    titleEn: 'Practical Scenarios',
    icon: 'ClipboardList',
    subchapters: [],
  },
  {
    id: 'macos-support',
    order: 11,
    titleHe: 'macOS ותמיכה ארגונית',
    titleEn: 'macOS & Enterprise Support',
    icon: 'Apple',
    subchapters: [
      {
        id: 'macos-foundations',
        chapterId: 'macos-support',
        order: 1,
        title: 'היכרות עם סביבת Mac',
        lessons: [
          {
            id: 'macos-architecture',
            subchapterId: 'macos-foundations',
            order: 1,
            title: 'Apple Silicon, Intel and macOS',
            description: '',
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          },
          {
            id: 'macos-users-apps',
            subchapterId: 'macos-foundations',
            order: 2,
            title: 'משתמשים, הרשאות והתקנת תוכנות',
            description: '',
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          },
        ],
      },
      {
        id: 'macos-troubleshooting',
        chapterId: 'macos-support',
        order: 2,
        title: 'אבחון וטיפול בתקלות',
        lessons: [
          {
            id: 'macos-performance',
            subchapterId: 'macos-troubleshooting',
            order: 1,
            title: 'Activity Monitor, Console וביצועים',
            description: '',
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          },
          {
            id: 'macos-networking',
            subchapterId: 'macos-troubleshooting',
            order: 2,
            title: 'רשתות, VPN, SMB וציוד היקפי',
            description: '',
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          },
          {
            id: 'macos-recovery',
            subchapterId: 'macos-troubleshooting',
            order: 3,
            title: 'Recovery, Safe Mode, Disk Utility ו-Time Machine',
            description: '',
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          },
        ],
      },
      {
        id: 'macos-security',
        chapterId: 'macos-support',
        order: 3,
        title: 'אבטחת macOS',
        lessons: [
          {
            id: 'macos-filevault',
            subchapterId: 'macos-security',
            order: 1,
            title: 'FileVault ומפתחות שחזור',
            description: '',
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          },
          {
            id: 'macos-system-security',
            subchapterId: 'macos-security',
            order: 2,
            title: 'Gatekeeper, SIP והרשאות פרטיות',
            description: '',
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          },
        ],
      },
      {
        id: 'macos-enterprise',
        chapterId: 'macos-support',
        order: 4,
        title: 'ניהול מחשבי Mac בארגון',
        lessons: [
          {
            id: 'macos-mdm',
            subchapterId: 'macos-enterprise',
            order: 1,
            title: 'Apple Business Manager, ADE ו-MDM',
            description: '',
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          },
          {
            id: 'macos-intune-jamf',
            subchapterId: 'macos-enterprise',
            order: 2,
            title: 'Intune and Jamf',
            description: '',
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          },
          {
            id: 'macos-identity',
            subchapterId: 'macos-enterprise',
            order: 3,
            title: 'Entra ID, Platform SSO and Compliance',
            description: '',
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          },
        ],
      },
    ],
  },
];

const baseCurriculum = baseCurriculumJson as unknown as Curriculum;
const curriculumParts = [
  chapters2To4Json,
  chapters5To7Json,
  chapters8To10Json,
  macosCurriculumJson,
] as unknown as Curriculum[];
const storageUpdates = storageUpdatesJson as unknown as Curriculum;

const lessonUpdates = new Map<string, Lesson>(
  storageUpdates.chapters
    .flatMap(chapter => chapter.subchapters)
    .flatMap(subchapter => subchapter.lessons)
    .filter(lesson => lesson.content.trim().length > 0)
    .map(lesson => [lesson.id, lesson]),
);

function applyLessonUpdates(chapter: Chapter): Chapter {
  return {
    ...chapter,
    subchapters: chapter.subchapters.map(subchapter => ({
      ...subchapter,
      lessons: subchapter.lessons.map(lesson => lessonUpdates.get(lesson.id) ?? lesson),
    })),
  };
}

const completeChaptersById = new Map(
  baseCurriculum.chapters.map(chapter => [chapter.id, chapter]),
);

for (const curriculumPart of curriculumParts) {
  for (const chapter of curriculumPart.chapters) {
    completeChaptersById.set(chapter.id, chapter);
  }
}

const completeChapters = [...completeChaptersById.values()].map(applyLessonUpdates);
const completeChapterIds = new Set(completeChapters.map(chapter => chapter.id));

export const INITIAL_CHAPTERS: Chapter[] = [
  ...completeChapters,
  ...LEGACY_INITIAL_CHAPTERS.filter(chapter => !completeChapterIds.has(chapter.id)),
].sort((a, b) => a.order - b.order);
