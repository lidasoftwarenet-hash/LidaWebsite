import { lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/dashboard/DashboardPage';

const ChapterPage = lazy(() => import('./pages/chapter/ChapterPage').then(module => ({ default: module.ChapterPage })));
const LessonPage = lazy(() => import('./pages/lesson/LessonPage').then(module => ({ default: module.LessonPage })));
const ImportExportPage = lazy(() => import('./pages/import-export/ImportExportPage').then(module => ({ default: module.ImportExportPage })));
const PlayPage = lazy(() => import('./pages/play/PlayPage').then(module => ({ default: module.PlayPage })));
const TroubleshootingPage = lazy(() => import('./pages/play/TroubleshootingPage').then(module => ({ default: module.TroubleshootingPage })));
const DailyChallengePage = lazy(() => import('./pages/play/DailyChallengePage').then(module => ({ default: module.DailyChallengePage })));
const FlashcardsPage = lazy(() => import('./pages/play/FlashcardsPage').then(module => ({ default: module.FlashcardsPage })));
const BattleModePage = lazy(() => import('./pages/play/BattleModePage').then(module => ({ default: module.BattleModePage })));
const ModernITRadio = lazy(() => import('./pages/media/ModernITRadio').then(module => ({ default: module.ModernITRadio })));
const WorkPage = lazy(() => import('./pages/work/WorkPage').then(module => ({ default: module.WorkPage })));
const HelpdeskSimulatorPage = lazy(() => import('./pages/work/HelpdeskSimulatorPage').then(module => ({ default: module.HelpdeskSimulatorPage })));
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage').then(module => ({ default: module.ProfilePage })));

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export default function App() {
  return (
    <BrowserRouter basename={routerBasename}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/play" element={<PlayPage />} />
          <Route path="/play/troubleshooting" element={<TroubleshootingPage />} />
          <Route path="/play/challenge" element={<DailyChallengePage />} />
          <Route path="/play/flashcards" element={<FlashcardsPage />} />
          <Route path="/play/battle" element={<BattleModePage />} />
          <Route path="/media" element={<ModernITRadio />} />
          <Route path="/work" element={<WorkPage />} />
          <Route path="/work/helpdesk" element={<HelpdeskSimulatorPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/chapter/:chapterId" element={<ChapterPage />} />
          <Route path="/chapter/:chapterId/lesson/:lessonId" element={<LessonPage />} />
          <Route path="/import-export" element={<ImportExportPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
