import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { Navbar } from './components/Navbar';
import { TetMusicPlayer } from './components/TetMusicPlayer';
import { GlobalNoticeHost } from './components/GameNoticePopup';
import { GameMenuPage } from './pages/GameMenuPage';
import { GamePlayerPage } from './pages/GamePlayerPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { RoomsPage } from './pages/RoomsPage';
import { AdminPage } from './pages/AdminPage';
import { TetScene3D } from './components/TetScene3D';
import { SEASON_CONFIG } from './config/season';

const AppShell: React.FC = () => {
  const location = useLocation();
  const isPlayingGame = location.pathname.startsWith('/play/');

  return (
    <div className="relative min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-gradient-to-b from-[#2b0308] via-[#1a0105] to-[#0c0003] text-white">
      <TetScene3D />
      <Navbar />

      <main
        className={`relative z-10 flex-1 ${isPlayingGame ? 'pb-4 md:pb-8' : 'pb-24 md:pb-12'}`}
        style={{ isolation: 'isolate' }}
      >
        <Routes>
          <Route path="/" element={<GameMenuPage />} />
          <Route path="/rooms" element={<RoomsPage />} />
          <Route path="/play/:gameId" element={<GamePlayerPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {!isPlayingGame && (
        <footer className="relative z-10 text-center py-6 px-4 text-xs text-amber-200/50 border-t border-white/5 pb-20 md:pb-6">
          <p>{SEASON_CONFIG.greeting}</p>
          <p className="mt-1 text-[11px] text-white/30">
            {SEASON_CONFIG.brandName} • Sẵn sàng mở rộng cho nhiều mùa Tết
          </p>
        </footer>
      )}

      <TetMusicPlayer />
      <GlobalNoticeHost />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <AppShell />
      </Router>
    </AuthProvider>
  );
};

export default App;

