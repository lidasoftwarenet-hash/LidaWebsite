import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { ChapterPage } from './pages/chapter/ChapterPage';
import { LessonPage } from './pages/lesson/LessonPage';
import { ImportExportPage } from './pages/import-export/ImportExportPage';
import { PlayPage } from './pages/play/PlayPage';
import { TroubleshootingPage } from './pages/play/TroubleshootingPage';
import { DailyChallengePage } from './pages/play/DailyChallengePage';
import { FlashcardsPage } from './pages/play/FlashcardsPage';
import { BattleModePage } from './pages/play/BattleModePage';
import { ModernITRadio } from './pages/media/ModernITRadio';
import { WorkPage } from './pages/work/WorkPage';
import { HelpdeskSimulatorPage } from './pages/work/HelpdeskSimulatorPage';
import { ProfilePage } from './pages/profile/ProfilePage';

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
