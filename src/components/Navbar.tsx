import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  Trophy,
  Gamepad2,
  LogOut,
  LogIn,
  Coins,
  User as UserIcon,
  Gift,
  Users,
  Shield,
  Music,
  Mic,
  MicOff,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { SEASON_CONFIG } from '../config/season';
import { soundEffects } from '../games/tet/soundEffects';
import { DailyCheckInModal } from './DailyCheckInModal';

export const Navbar: React.FC = () => {
  const { player, loading, isAdmin, hasCheckedInToday, signInWithGoogle, signOutUser, isFirebaseConfigured } = useAuth();
  const [isMuted, setIsMuted] = useState(() => soundEffects.isMuted());
  const [menuOpen, setMenuOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [musicDiscHidden, setMusicDiscHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tet_music_disc_hidden') === '1';
    } catch {
      return false;
    }
  });
  const location = useLocation();

  useEffect(() => {
    const onVis = (e: Event) => {
      const hidden = (e as CustomEvent<{ hidden?: boolean }>).detail?.hidden;
      if (typeof hidden === 'boolean') setMusicDiscHidden(hidden);
    };
    window.addEventListener('tet-music-disc-visibility', onVis);
    return () => window.removeEventListener('tet-music-disc-visibility', onVis);
  }, []);

  const toggleMusicDisc = (nextHidden: boolean, openPanel = false) => {
    setMusicDiscHidden(nextHidden);
    try {
      localStorage.setItem('tet_music_disc_hidden', nextHidden ? '1' : '0');
    } catch {
      // ignore
    }
    window.dispatchEvent(
      new CustomEvent('tet-music-disc-visibility', { detail: { hidden: nextHidden, openPanel } })
    );
  };

  const toggleSound = () => {
    const nextMuted = soundEffects.toggleMute();
    setIsMuted(nextMuted);
    if (!nextMuted) {
      soundEffects.play('coin');
    }
  };

  const isLeaderboard = location.pathname === '/leaderboard';
  const isRooms = location.pathname === '/rooms';
  const isPlayingGame = location.pathname.startsWith('/play/');

  return (
    <header className={`${isPlayingGame ? 'hidden md:block ' : ''}sticky top-0 z-40 bg-[#1a0307]/95 md:bg-black/55 md:backdrop-blur-xl border-b border-amber-500/20 px-3 sm:px-6 py-2.5`}>
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
        {/* Brand */}
        <Link
          to="/"
          onClick={() => soundEffects.play('click')}
          className="flex items-center gap-2.5 group shrink-0"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-red-600 to-amber-500 flex items-center justify-center shadow-lg shadow-amber-900/40 group-hover:scale-105 transition-transform text-xl">
            🧧
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-base sm:text-lg font-black tracking-wide bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-transparent font-serif-elegant">
                {SEASON_CONFIG.brandName}
              </span>
              <span className="hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                {SEASON_CONFIG.year}
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-amber-200/70 hidden xs:block">
              {SEASON_CONFIG.seasonLabel}
            </p>
          </div>
        </Link>

        {/* Nav Links */}
        <nav className="hidden md:flex items-center gap-1 bg-white/5 border border-white/10 rounded-full p-1">
          <Link
            to="/"
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${!isLeaderboard && !isRooms
              ? 'bg-amber-500 text-red-950 shadow'
              : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Kho Game</span>
          </Link>
          <Link
            to="/rooms"
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${isRooms
              ? 'bg-emerald-400 text-emerald-950 shadow'
              : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Chơi Phòng</span>
          </Link>
          <Link
            to="/leaderboard"
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${isLeaderboard
              ? 'bg-amber-500 text-red-950 shadow'
              : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Bảng Xếp Hạng</span>
          </Link>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Coins chip */}
          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs font-bold">
            <Coins className="w-3.5 h-3.5 text-yellow-300" />
            <span>{player.coins.toLocaleString('vi-VN')}</span>
          </div>

          {/* Daily Check-in Button */}
          <button
            onClick={() => {
              soundEffects.play('click');
              setCheckInOpen(true);
            }}
            className="relative w-8 h-8 flex items-center justify-center rounded-full bg-red-600/30 hover:bg-red-500/40 border border-amber-400/40 text-amber-200 transition-all active:scale-95 shrink-0"
            title="Điểm danh nhận thưởng mỗi ngày"
          >
            <Gift className="w-4 h-4" />
            {!hasCheckedInToday && !player.isGuest && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 border border-white animate-pulse" />
            )}
          </button>

          {/* Admin 1-click shortcut (circle on mobile, pill on desktop) */}
          {isAdmin && (
            <Link
              to="/admin"
              className="w-8 h-8 sm:w-auto sm:px-2.5 sm:py-1.5 flex items-center justify-center gap-1 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/50 text-amber-200 text-xs font-black transition-all active:scale-95 shrink-0"
              title="Trang Admin"
            >
              <Shield className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          {/* Sound toggle */}
          <button
            onClick={toggleSound}
            className={`w-8 h-8 flex items-center justify-center rounded-full border transition-all active:scale-95 shrink-0 ${isMuted
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
              : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
              }`}
            title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Show Music Disc button when user previously hid it (works for guests & signed-in!) */}
          {musicDiscHidden && (
            <button
              onClick={() => toggleMusicDisc(false, false)}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 transition-all active:scale-95 shrink-0"
              title="Bật lại đĩa nhạc Tết nổi"
            >
              <Music className="w-4 h-4" />
            </button>
          )}

          {/* Auth / User Profile */}
          {loading ? (
            <div className="w-8 h-8 rounded-full bg-white/10 animate-pulse" />
          ) : player.isGuest ? (
            <button
              onClick={signInWithGoogle}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-gray-900 hover:bg-amber-50 active:scale-95 text-xs font-bold shadow transition-all"
              title={
                isFirebaseConfigured
                  ? 'Đăng nhập bằng Google'
                  : 'Cần cấu hình Firebase .env để dùng Google SSO'
              }
            >
              <LogIn className="w-3.5 h-3.5 text-red-600" />
              <span className="hidden xs:inline">Google</span>
            </button>
          ) : (
            <div className="relative shrink-0">
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center justify-center sm:gap-2 p-0.5 sm:pl-1 sm:pr-2.5 sm:py-1 rounded-full bg-white/10 hover:bg-white/20 border border-amber-400/30 transition-all shrink-0"
                aria-label="Mở menu tài khoản"
              >
                {player.photoURL ? (
                  <img
                    src={player.photoURL}
                    alt={player.displayName}
                    className="w-7 h-7 sm:w-6 sm:h-6 rounded-full object-cover shrink-0 block"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 sm:w-6 sm:h-6 rounded-full bg-amber-500/30 flex items-center justify-center shrink-0">
                    <UserIcon className="w-3.5 h-3.5 text-amber-200" />
                  </div>
                )}
                <span className="text-xs font-semibold max-w-[90px] truncate hidden sm:inline">
                  {player.displayName}
                </span>
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#24060b] border border-amber-500/30 shadow-2xl p-3 z-50 animate-fadeIn">
                    <p className="text-xs font-bold text-white truncate">{player.displayName}</p>
                    {player.email && (
                      <p className="text-[11px] text-white/50 truncate mb-2">{player.email}</p>
                    )}
                    <div className="flex items-center justify-between text-xs text-amber-200 py-2 border-y border-white/10 mb-2">
                      <span>Số xu</span>
                      <span className="font-bold">{player.coins.toLocaleString('vi-VN')} xu</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMusicDisc(!musicDiscHidden, false)}
                      className="w-full mb-2 flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white/85 transition-all"
                    >
                      <span className="flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-amber-300" />
                        Đĩa nhạc nổi
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          musicDiscHidden
                            ? 'bg-white/10 text-white/50'
                            : 'bg-emerald-500/25 text-emerald-300'
                        }`}
                      >
                        {musicDiscHidden ? 'Đang ẩn' : 'Đang hiện'}
                      </span>
                    </button>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="w-full mb-2 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200 text-xs font-bold transition-all"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>Trang Admin</span>
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        signOutUser();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-bold transition-all"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <DailyCheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />

      {/* Mobile Bottom Navigation Bar (hidden inside games to avoid mis-taps & save space) */}
      {!isPlayingGame && createPortal(
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#1a0307]/98 border-t border-amber-500/25 pb-safe">
          <div className="grid grid-cols-3 h-14">
            <Link
              to="/"
              onClick={() => soundEffects.play('click')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${!isRooms && !isLeaderboard ? 'text-amber-300' : 'text-white/55'
                }`}
            >
              <Gamepad2 className="w-5 h-5" />
              <span>Kho Game</span>
            </Link>
            <Link
              to="/rooms"
              onClick={() => soundEffects.play('click')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${isRooms ? 'text-emerald-300' : 'text-white/55'
                }`}
            >
              <Users className="w-5 h-5" />
              <span>Chơi Phòng</span>
            </Link>
            <Link
              to="/leaderboard"
              onClick={() => soundEffects.play('click')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${isLeaderboard ? 'text-amber-300' : 'text-white/55'
                }`}
            >
              <Trophy className="w-5 h-5" />
              <span>Xếp Hạng</span>
            </Link>
          </div>
        </nav>,
        document.body
      )}
    </header>
  );
};

