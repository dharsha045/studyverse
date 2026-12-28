import React from 'react';
import { AlertOctagon, Loader2 } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { Button } from './components/ui/Button';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { StudyverseProvider, useStudyverse } from './context/StudyverseContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CalendarPage } from './pages/CalendarPage';
import { DashboardPage } from './pages/DashboardPage';
import { FocusPage } from './pages/FocusPage';
import { GamingPage } from './pages/GamingPage';
import { MissionsPage } from './pages/MissionsPage';
import { ProgressionPage } from './pages/ProgressionPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubjectsPage } from './pages/SubjectsPage';

const StudyverseContent: React.FC = () => {
  const { ready, loadError, route, reloadFromDb } = useStudyverse();

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#030506]">
        <div className="max-w-md w-full hud-panel hud-panel-glow p-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-rose-400">
            <AlertOctagon className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-white">Local Storage Unavailable</h1>
          <p className="text-sm text-zinc-400">{loadError}</p>
          <Button variant="primary" onClick={() => reloadFromDb()} className="w-full">
            Retry Connection
          </Button>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#030506]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-accent/45 bg-accent/15 text-accent-bright shadow-glow">
          <svg viewBox="0 0 32 32" className="h-9 w-9" fill="none">
            <path d="M16 3 L28 10 L28 22 L16 29 L4 22 L4 10 Z" stroke="currentColor" strokeWidth="2.2" />
            <path
              d="M11 12.5 L16 9.5 L21 12.5 L16 16 L11 19.5 L16 22.5 L21 19.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="text-center space-y-1">
          <div className="text-lg font-black tracking-[0.2em] text-white">
            STUDY<span className="text-accent-bright">VERSE</span>
          </div>
          <div className="inline-flex items-center gap-2 font-mono text-xs text-zinc-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-bright" />
            Initializing local database...
          </div>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardPage />;
      case 'focus':
        return <FocusPage />;
      case 'missions':
        return <MissionsPage />;
      case 'subjects':
        return <SubjectsPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'progression':
        return <ProgressionPage />;
      case 'gaming':
        return <GamingPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <AppShell>{renderPage()}</AppShell>;
};

export function App() {
  return (
    <ErrorBoundary>
      <StudyverseProvider>
        <StudyverseContent />
      </StudyverseProvider>
    </ErrorBoundary>
  );
}

export default App;
