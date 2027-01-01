import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { SupabaseSetupNotice } from './components/SupabaseSetupNotice';
import { useAuth } from './hooks/useAuth';
import { loadKidsProgress } from './services/kidsService';
import { ExercisesPage } from './pages/ExercisesPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MaterialReaderPage } from './pages/MaterialReaderPage';
import { MaterialsPage } from './pages/MaterialsPage';
import { RepertoirePage } from './pages/RepertoirePage';
import { SettingsPage } from './pages/SettingsPage';
import { SongEditorPage } from './pages/SongEditorPage';
import { SongReaderPage } from './pages/SongReaderPage';
import { ToolsPage } from './pages/ToolsPage';

function AuthenticatedApp() {
  const { user, loading, isConfigured, signIn, signOut } = useAuth();

  useEffect(() => {
    if (!user?.id) return;
    void loadKidsProgress(user.id);
  }, [user?.id]);

  if (!isConfigured) {
    return <SupabaseSetupNotice />;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage onSignIn={signIn} />;
  }

  return (
    <Routes>
      <Route path="/" element={<RepertoirePage userId={user.id} />} />
      <Route path="/songs/new" element={<SongEditorPage userId={user.id} />} />
      <Route path="/songs/:id" element={<SongReaderPage userId={user.id} />} />
      <Route
        path="/songs/:id/edit"
        element={<SongEditorPage userId={user.id} />}
      />
      <Route path="/exercises" element={<ExercisesPage userId={user.id} />} />
      <Route path="/materials" element={<MaterialsPage userId={user.id} />} />
      <Route
        path="/materials/:id"
        element={<MaterialReaderPage userId={user.id} />}
      />
      <Route path="/tools" element={<ToolsPage userId={user.id} />} />
      <Route
        path="/tuner"
        element={<Navigate to="/tools?tab=tuner" replace />}
      />
      <Route
        path="/metronome"
        element={<Navigate to="/tools?tab=metronome" replace />}
      />
      <Route
        path="/settings"
        element={
          <SettingsPage
            userId={user.id}
            userEmail={user.email}
            onSignOut={signOut}
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/conheca" element={<LandingPage />} />
        <Route path="/*" element={<AuthenticatedApp />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
