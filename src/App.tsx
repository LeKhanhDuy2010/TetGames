import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { Navbar } from './components/Navbar';
import { TetMusicPlayer } from './components/TetMusicPlayer';
import { GameMenuPage } from './pages/GameMenuPage';
import { GamePlayerPage } from './pages/GamePlayerPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { RoomsPage } from './pages/RoomsPage';
import { AdminPage } from './pages/AdminPage';
import { TetScene3D } from './components/TetScene3D';
import { SEASON_CONFIG } from './config/season';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <div className="relative min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-gradient-to-b from-[#2b0308] via-[#1a0105] to-[#0c0003] text-white selection:bg-amber-500 selection:text-red-950">
          <TetScene3D />
          <Navbar />

          <main className="flex-1 pb-24 md:pb-12">
            <Routes>
              <Route path="/" element={<GameMenuPage />} />
              <Route path="/rooms" element={<RoomsPage />} />
              <Route path="/play/:gameId" element={<GamePlayerPage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <footer className="relative z-10 text-center py-6 px-4 text-xs text-amber-200/50 border-t border-white/5">
            <p>{SEASON_CONFIG.greeting}</p>
            <p className="mt-1 text-[11px] text-white/30">
              {SEASON_CONFIG.brandName} • Sẵn sàng mở rộng cho nhiều mùa Tết
            </p>
          </footer>

          <TetMusicPlayer />
        </div>
      </Router>
    </AuthProvider>
  );
};

export default App;

