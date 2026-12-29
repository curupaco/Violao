import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { SupabaseSetupNotice } from './components/SupabaseSetupNotice';
import { useAuth } from './hooks/useAuth';
import { ComingSoonPage } from './pages/ComingSoonPage';
import { LoginPage } from './pages/LoginPage';
import { RepertoirePage } from './pages/RepertoirePage';
import { SettingsPage } from './pages/SettingsPage';
import { SongEditorPage } from './pages/SongEditorPage';
import { SongReaderPage } from './pages/SongReaderPage';

export function App() {
  const { user, loading, isConfigured, signIn, signOut } = useAuth();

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
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RepertoirePage userId={user.id} />} />
        <Route path="/songs/new" element={<SongEditorPage userId={user.id} />} />
        <Route path="/songs/:id" element={<SongReaderPage userId={user.id} />} />
        <Route
          path="/songs/:id/edit"
          element={<SongEditorPage userId={user.id} />}
        />
        <Route
          path="/tuner"
          element={
            <ComingSoonPage
              title="Afinador"
              description="Afinador cromático pelo microfone para conferir as cordas antes do treino."
            />
          }
        />
        <Route
          path="/exercises"
          element={
            <ComingSoonPage
              title="Exercícios"
              description="Treinos de troca de acordes, ritmo e metrônomo integrado ao seu estudo."
            />
          }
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
    </BrowserRouter>
  );
}

export default App;
