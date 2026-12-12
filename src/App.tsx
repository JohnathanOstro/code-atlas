import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { FeedbackProvider } from '@/components/ui/Feedback'
import { PrefsProvider } from '@/lib/prefs'
import DashboardPage from '@/pages/DashboardPage'
import GlobalCheatSheetPage from '@/pages/GlobalCheatSheetPage'
import LearningPage from '@/pages/LearningPage'
import NewProjectWizard from '@/pages/NewProjectWizard'
import NotesPage from '@/pages/NotesPage'
import OverviewPage from '@/pages/OverviewPage'
import ProjectCheatSheetPage from '@/pages/ProjectCheatSheetPage'
import ProjectLayout from '@/pages/ProjectLayout'
import ProjectSettingsPage from '@/pages/ProjectSettingsPage'
import ReleasesPage from '@/pages/ReleasesPage'
import RoadmapPage from '@/pages/RoadmapPage'
import SettingsPage from '@/pages/SettingsPage'
import TasksPage from '@/pages/TasksPage'
import TrashPage from '@/pages/TrashPage'

export default function App() {
  return (
    <PrefsProvider>
      <FeedbackProvider>
        <HashRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="archive" element={<DashboardPage archive />} />
              <Route path="new" element={<NewProjectWizard />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="cheatsheet" element={<GlobalCheatSheetPage />} />
              <Route path="trash" element={<TrashPage />} />
              <Route path="p/:projectId" element={<ProjectLayout />}>
                <Route index element={<OverviewPage />} />
                <Route path="roadmap" element={<RoadmapPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="learning" element={<LearningPage />} />
                <Route path="cheatsheet" element={<ProjectCheatSheetPage />} />
                <Route path="notes" element={<NotesPage />} />
                <Route path="releases" element={<ReleasesPage />} />
                <Route path="settings" element={<ProjectSettingsPage />} />
              </Route>
              <Route path="*" element={<DashboardPage />} />
            </Route>
          </Routes>
        </HashRouter>
      </FeedbackProvider>
    </PrefsProvider>
  )
}
