import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  Play,
  Users,
  Clock,
  AlertCircle,
  X,
  Trophy,
  Plus,
  Gift,
  Megaphone,
} from 'lucide-react';
import { GAMES, GAME_CATEGORIES, type GameCategory } from '../games/registry';
import { SEASON_CONFIG } from '../config/season';
import { useAuth } from '../hooks/useAuth';
import { soundEffects } from '../games/tet/soundEffects';
import { DailyCheckInModal } from '../components/DailyCheckInModal';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { fetchSiteSettings, type SiteSettings } from '../services/playerService';

export const GameMenuPage: React.FC = () => {
  const navigate = useNavigate();
  const { player, hasCheckedInToday, nextCheckInReward, authError, clearAuthError, signInWithGoogle, isFirebaseConfigured } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<GameCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({ announcement: '', disabledGameIds: [] });
  const [activeCarouselIdx, setActiveCarouselIdx] = useState(0);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetchSiteSettings().then(setSiteSettings);
  }, []);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES.filter((game) => {
      if (siteSettings.disabledGameIds.includes(game.id)) return false;
      const matchesCat = selectedCategory === 'all' || game.category === selectedCategory;
      const matchesQuery =
        !q ||
        game.title.toLowerCase().includes(q) ||
        game.subtitle.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q) ||
        game.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [selectedCategory, searchQuery, siteSettings.disabledGameIds]);

  // Reset carousel index cleanly when category/search changes
  useEffect(() => {
    setActiveCarouselIdx(0);
    if (carouselRef.current) {
      carouselRef.current.scrollLeft = 0;
    }
  }, [selectedCategory, searchQuery]);

  // Lightweight horizontal scroll-snap tracker (native CSS snap handles all physics!)
  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let bestIdx = 0;
    let bestDist = Infinity;
    const children = el.querySelectorAll<HTMLElement>('[data-carousel-idx]');
    children.forEach((child, idx) => {
      const childCenter = child.offsetLeft + child.offsetWidth / 2;
      const dist = Math.abs(childCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    setActiveCarouselIdx((prev) => (prev === bestIdx ? prev : bestIdx));
  };

  const scrollToCarouselCard = (idx: number) => {
    const el = carouselRef.current;
    if (!el) return;
    const target = el.querySelector<HTMLElement>(`[data-carousel-idx="${idx}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    soundEffects.play('click');
    setActiveCarouselIdx(idx);
  };

  const availableCount = GAMES.filter((g) => g.status === 'available').length;

  const handleOpenGame = (gameId: string, status: 'available' | 'coming-soon') => {
    if (status !== 'available') return;
    soundEffects.play('click');
    if (gameId === 'baucua-multiplayer') {
      navigate('/rooms?game=baucua');
      return;
    }
    navigate(`/play/${gameId}`);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 relative z-10 space-y-6 sm:space-y-8">
      {/* Compact Live Admin Announcement Ticker */}
      {siteSettings.announcement && (
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-red-600/20 border border-amber-300/35 text-amber-100 text-[11px] sm:text-xs font-bold shadow animate-fadeIn">
          <Megaphone className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
          <span className="truncate">{siteSettings.announcement}</span>
        </div>
      )}

      {/* Auth Error Alert */}
      {authError && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-950/80 border border-rose-500/40 text-rose-100 text-xs sm:text-sm animate-fadeIn">
          <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
          <p className="flex-1">{authError}</p>
          <button
            onClick={clearAuthError}
            className="text-rose-300 hover:text-white p-0.5"
            aria-label="Đóng thông báo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Banner with 3D Parallax Tilt (compact on mobile so game cards peek right above the fold!) */}
      <Tilt3DCard
        maxTilt={4.5}
        className="overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#5a0a14]/70 via-[#35050b]/60 to-[#1a0206]/72 md:backdrop-blur-md p-4 sm:p-7 shadow-2xl"
      >
        <div
          className="absolute -right-10 -top-10 text-[120px] sm:text-[170px] opacity-15 pointer-events-none select-none z-pop-sm"
        >
          🌸
        </div>
        <div
          className="absolute -left-6 -bottom-6 text-[90px] sm:text-[130px] opacity-10 pointer-events-none select-none z-pop-sm"
        >
          🏮
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 z-pop-md">
          <div className="space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/35 text-amber-200 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {SEASON_CONFIG.emoji} {SEASON_CONFIG.seasonLabel} • {availableCount} game sẵn sàng
              </span>
            </div>
            <h1 className="text-xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-amber-100 via-yellow-300 to-amber-400 bg-clip-text text-transparent font-serif-elegant">
              Sân Chơi Hội Xuân {SEASON_CONFIG.brandName}
            </h1>
            <p className="text-xs sm:text-base text-amber-100/80 leading-relaxed hidden sm:block">
              Không gian game Tết vui nhộn cùng gia đình và bạn bè. Chọn một trò bên dưới để bắt đầu
              chơi ngay trên trình duyệt, không cần cài đặt.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
            {player.isGuest ? (
              <button
                onClick={signInWithGoogle}
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-white text-gray-900 hover:bg-amber-50 active:scale-95 text-sm font-bold shadow-lg transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.73 0 3.28.6 4.5 1.76l3.37-3.37C17.83 1.54 15.17.5 12 .5 7.31.5 3.26 3.19 1.29 7.1l3.91 3.04C6.13 7.3 8.82 5.04 12 5.04z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.76 2.91c2.2-2.03 3.66-5.02 3.66-8.73z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.2 14.86A7.18 7.18 0 014.82 12c0-.99.18-1.95.48-2.86L1.39 6.1A11.48 11.48 0 00.5 12c0 1.85.44 3.6 1.22 5.15l3.48-2.29z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23.5c3.24 0 5.95-1.07 7.93-2.9l-3.76-2.91c-1.07.72-2.45 1.15-4.17 1.15-3.18 0-5.87-2.15-6.8-5.04l-3.91 3.04C3.26 20.81 7.31 23.5 12 23.5z"
                  />
                </svg>
                <span>Đăng nhập Google</span>
              </button>
            ) : (
              <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-100 text-xs sm:text-sm font-semibold">
                {player.photoURL && (
                  <img
                    src={player.photoURL}
                    alt={player.displayName}
                    className="w-6 h-6 rounded-full"
                    referrerPolicy="no-referrer"
                  />
                )}
                <span>Xin chào, {player.displayName}!</span>
              </div>
            )}

            <button
              onClick={() => {
                soundEffects.play('click');
                setCheckInOpen(true);
              }}
              className={`hidden sm:flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl border text-sm font-bold transition-all active:scale-95 ${!player.isGuest && !hasCheckedInToday
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-red-950 border-amber-300 shadow-lg shadow-amber-900/40'
                  : 'bg-red-600/25 hover:bg-red-500/35 border-amber-400/35 text-amber-200'
                }`}
            >
              <Gift className="w-4 h-4" />
              <span>
                {player.isGuest
                  ? 'Điểm danh nhận lì xì'
                  : hasCheckedInToday
                    ? 'Đã điểm danh hôm nay'
                    : `Điểm danh +${nextCheckInReward.toLocaleString('vi-VN')} xu`}
              </span>
            </button>

            <button
              onClick={() => {
                soundEffects.play('click');
                navigate('/rooms');
              }}
              className="hidden sm:flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-sm font-bold transition-all active:scale-95"
            >
              <Users className="w-4 h-4" />
              <span>Chơi Phòng (Nhiều Game)</span>
            </button>

            <button
              onClick={() => navigate('/leaderboard')}
              className="hidden sm:flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-sm font-bold transition-all active:scale-95"
            >
              <Trophy className="w-4 h-4" />
              <span>Bảng Xếp Hạng</span>
            </button>

            {!isFirebaseConfigured && (
              <p className="text-[11px] text-amber-200/60 text-center max-w-[210px]">
                Đang chạy chế độ Khách (chưa gắn Firebase .env)
              </p>
            )}
          </div>
        </div>
      </Tilt3DCard>

      {/* Search + Category Filter */}
      <section className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {GAME_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  soundEffects.play('click');
                }}
                className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-all active:scale-95 ${active
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 border-amber-300 shadow-[0_2px_14px_rgba(245,158,11,0.35)]'
                  : 'bg-white/5 hover:bg-white/10 text-white/75 border-white/10'
                  }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-amber-300/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm game..."
            className="w-full pl-9 pr-3 py-2 rounded-full bg-black/40 border border-white/15 focus:border-amber-400/60 text-sm text-white placeholder:text-white/40 outline-none transition-all"
          />
        </div>
      </section>

      {/* Games Showcase: Native Swipeable Carousel on Mobile + 3D Mouse-Tilt Grid on Desktop */}
      <section>
        {filteredGames.length === 0 ? (
          <div className="text-center py-16 rounded-3xl bg-white/5 border border-white/10">
            <p className="text-3xl mb-2">🔍</p>
            <p className="text-amber-100/80 text-sm">Không tìm thấy game phù hợp.</p>
          </div>
        ) : (
          <>
            {/* ===== MOBILE: 3D Coverflow Bookshelf Carousel + Quick Grid ===== */}
            <div className="md:hidden space-y-3">
              {/* 3D Perspective Shelf Stage */}
              <div className="relative">
                <div
                  ref={carouselRef}
                  onScroll={handleCarouselScroll}
                  style={{ perspective: '950px' }}
                  className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-3 px-[12vw] pt-16 pb-3 select-none relative z-10"
                >
                  {filteredGames.map((game, idx) => {
                    const isAvailable = game.status === 'available';
                    const isActive = activeCarouselIdx === idx;
                    const isLeft = idx < activeCarouselIdx;
                    const rotY = isActive ? '0deg' : isLeft ? '22deg' : '-22deg';
                    const scale = isActive ? 1 : 0.86;
                    const shiftX = isActive ? '0px' : isLeft ? '-4px' : '4px';
                    return (
                      <div
                        key={game.id}
                        data-carousel-idx={idx}
                        className="snap-center shrink-0 w-[76vw] max-w-[300px]"
                        style={{
                          zIndex: isActive ? 20 : 10,
                        }}
                      >
                        <div
                          onClick={() => {
                            if (!isActive) {
                              scrollToCarouselCard(idx);
                              return;
                            }
                            handleOpenGame(game.id, game.status);
                          }}
                          style={{
                            transform: `perspective(950px) translateX(${shiftX}) rotateY(${rotY}) scale(${scale})`,
                            transformOrigin: isActive ? 'center center' : isLeft ? 'right center' : 'left center',
                          }}
                          className={`group relative rounded-[26px] border p-4 pt-3 bg-[#26060d] bg-gradient-to-br ${game.gradient} flex flex-col justify-between min-h-[220px] transition-all duration-300 ease-out active:scale-95 ${
                            isActive
                              ? 'is-active-focus border-amber-300 ring-2 ring-amber-400/65 shadow-[0_18px_36px_rgba(245,158,11,0.38)] opacity-100'
                              : 'border-amber-400/20 shadow-[0_10px_22px_rgba(0,0,0,0.55)] opacity-70'
                          }`}
                        >
                          {/* Metallic gold light sweep ONLY on active card */}
                          {isActive && (
                            <div className="card-shimmer-active absolute inset-0 rounded-[26px] overflow-hidden pointer-events-none" />
                          )}

                          <div className="relative z-10">
                            <div className="flex items-start justify-between gap-2 mb-2.5">
                              <div className="relative -mt-12 w-20 h-20 flex items-center justify-center">
                                <div className="absolute bottom-1 w-14 h-3 rounded-full bg-black/55 pointer-events-none" />
                                {game.id === 'vongquay' ? (
                                  <svg
                                    viewBox="0 0 100 100"
                                    className="relative z-10 w-20 h-20 pointer-events-none select-none"
                                  >
                                    <path d="M50 44 L30 90 M50 44 L70 90" stroke="#e9d5ff" strokeWidth="4.5" strokeLinecap="round" />
                                    <rect x="20" y="87" width="60" height="7" rx="3.5" fill="#fde047" stroke="#92400e" strokeWidth="1.5" />
                                    <g className="wheel-disk-only">
                                      <circle cx="50" cy="44" r="34" fill="#2e1065" stroke="#fbbf24" strokeWidth="5" />
                                      <path d="M50 44 L50 10 A34 34 0 0 1 74 20 Z" fill="#ef4444" />
                                      <path d="M50 44 L74 20 A34 34 0 0 1 84 44 Z" fill="#f59e0b" />
                                      <path d="M50 44 L84 44 A34 34 0 0 1 74 68 Z" fill="#ec4899" />
                                      <path d="M50 44 L74 68 A34 34 0 0 1 50 78 Z" fill="#10b981" />
                                      <path d="M50 44 L50 78 A34 34 0 0 1 26 68 Z" fill="#a855f7" />
                                      <path d="M50 44 L26 68 A34 34 0 0 1 16 44 Z" fill="#eab308" />
                                      <path d="M50 44 L16 44 A34 34 0 0 1 26 20 Z" fill="#f43f5e" />
                                      <path d="M50 44 L26 20 A34 34 0 0 1 50 10 Z" fill="#3b82f6" />
                                      <circle cx="50" cy="44" r="34" fill="none" stroke="#fef08a" strokeWidth="2.5" />
                                    </g>
                                    <circle cx="50" cy="44" r="8" fill="#fde047" stroke="#b45309" strokeWidth="2" />
                                    <circle cx="50" cy="44" r="3" fill="#78350f" />
                                    <polygon points="50,15 44,3 56,3" fill="#facc15" stroke="#92400e" strokeWidth="1.5" />
                                  </svg>
                                ) : (
                                  <img
                                    src={game.icon3d}
                                    alt={game.title}
                                    loading="eager"
                                    decoding="sync"
                                    className={`icon-3d-base icon-fx-${game.id} relative z-10 w-20 h-20 object-contain pointer-events-none select-none`}
                                  />
                                )}
                              </div>

                              {game.badge && (
                                <span
                                  className={`text-[10px] font-black tracking-wider px-2.5 py-1 rounded-full border shadow ${
                                    game.badge === 'ONLINE'
                                      ? 'bg-emerald-500/35 text-emerald-100 border-emerald-300/60'
                                      : 'bg-amber-400/35 text-yellow-100 border-amber-200/70'
                                  }`}
                                >
                                  {game.badge}
                                </span>
                              )}
                            </div>

                            <h2 className="text-lg font-black text-white leading-tight mb-0.5">{game.title}</h2>
                            <p className="text-xs font-bold text-amber-200/95 mb-2">{game.subtitle}</p>
                            <p className="text-xs text-white/80 leading-relaxed line-clamp-2">{game.description}</p>
                          </div>

                          <div className="relative z-10 pt-3 mt-3 border-t border-white/15 flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1 text-[11px] text-white/80 font-semibold">
                              <Users className="w-3.5 h-3.5 text-amber-300" />
                              {game.playersLabel}
                            </span>
                            {isAvailable && (
                              <span className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 text-red-950 text-xs font-black border-b-[3px] border-amber-800 shadow-lg">
                                <Play className="w-3 h-3 fill-current" />
                                Chơi ngay
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Decorative Mahogany & Brass Bookshelf Ledge */}
                <div className="-mx-1 -mt-1.5 relative z-0 pointer-events-none">
                  <div className="h-2 rounded-t-md bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />
                  <div className="h-2.5 rounded-b-lg bg-gradient-to-b from-[#6b151e] via-[#3c090e] to-[#1a0305] border-t border-amber-300/45 shadow-[0_10px_22px_rgba(0,0,0,0.75)]" />
                </div>
              </div>

              {/* Dots + Counter */}
              <div className="flex items-center justify-center gap-1.5 px-3">
                {filteredGames.map((g, idx) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => scrollToCarouselCard(idx)}
                    aria-label={`Xem ${g.title}`}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      activeCarouselIdx === idx
                        ? 'w-6 bg-gradient-to-r from-yellow-300 to-amber-500 shadow-[0_0_8px_rgba(251,191,36,0.7)]'
                        : 'w-2 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                ))}
                <span className="ml-2 text-[10px] font-black text-amber-200/80">
                  {Math.min(activeCarouselIdx + 1, filteredGames.length)}/{filteredGames.length}
                </span>
              </div>

              {/* Compact 2-Column Quick-Pick Grid (jump straight to any game!) */}
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-black uppercase tracking-wider text-amber-300/80 px-1">
                  Chọn nhanh tất cả ({filteredGames.length})
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {filteredGames.map((game, idx) => {
                    const isActive = activeCarouselIdx === idx;
                    return (
                      <button
                        key={game.id}
                        type="button"
                        onClick={() => handleOpenGame(game.id, game.status)}
                        className={`relative overflow-hidden flex items-center gap-2 p-2 rounded-2xl border text-left transition-all duration-200 active:scale-95 bg-[#24060c] bg-gradient-to-r ${game.gradient} ${
                          isActive
                            ? 'border-yellow-200 ring-2 ring-amber-400/80 shadow-[0_0_18px_rgba(251,191,36,0.5)] brightness-125 scale-[1.03] opacity-100 z-10'
                            : 'border-white/15 opacity-60 hover:opacity-90'
                        }`}
                      >
                        {isActive && (
                          <span className="card-shimmer-active absolute inset-0 rounded-2xl pointer-events-none" />
                        )}
                        <img
                          src={game.icon3d}
                          alt={game.title}
                          loading="eager"
                          decoding="sync"
                          className="relative z-10 w-9 h-9 object-contain shrink-0 pointer-events-none"
                        />
                        <div className="relative z-10 min-w-0 flex-1">
                          <p className={`text-xs font-extrabold truncate ${isActive ? 'text-yellow-100' : 'text-white'}`}>
                            {game.title}
                          </p>
                          <p className={`text-[10px] truncate ${isActive ? 'text-amber-200' : 'text-amber-200/75'}`}>
                            {game.playersLabel}
                          </p>
                        </div>
                        {isActive && (
                          <span className="relative z-10 w-2 h-2 rounded-full bg-yellow-300 shadow-[0_0_8px_rgba(253,224,71,0.95)] shrink-0 mr-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ===== DESKTOP: Full 3D Mouse-Tilt Grid ===== */}
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-12 pt-6 select-none">
            {filteredGames.map((game) => {
              const isAvailable = game.status === 'available';
              return (
                <div key={game.id} data-game-card-id={game.id}>
                  <Tilt3DCard
                    maxTilt={isAvailable ? 13 : 0}
                    glare={isAvailable}
                    onClick={() => handleOpenGame(game.id, game.status)}
                    className={`group flex flex-col justify-between rounded-[28px] border border-t-amber-200/45 border-x-amber-400/25 border-b-[7px] border-b-black/65 p-5 pt-4 bg-[#26060d] bg-gradient-to-br ${game.gradient} md:backdrop-blur-md shadow-[0_14px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.3)] md:transition-transform md:duration-200 ${isAvailable
                        ? 'cursor-pointer hover:shadow-[0_24px_45px_rgba(245,158,11,0.3),inset_0_1px_0_rgba(255,255,255,0.4)] active:border-b-[2px] active:translate-y-[5px]'
                        : 'opacity-75 cursor-not-allowed'
                      }`}
                  >
                    <div>
                      {/* Top Row: Calm at rest, signature 3D hover animation per game! */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="relative -mt-12 w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center z-pop-lg">
                          {/* Grounded 3D ambient shadow ellipse (no heavy blur-md tile blowout!) */}
                          <div className="absolute bottom-1 w-14 h-3 rounded-full bg-black/50 pointer-events-none" />
                          {game.id === 'vongquay' ? (
                            <svg
                              viewBox="0 0 100 100"
                              className="relative z-10 w-20 h-20 sm:w-24 sm:h-24 sm:drop-shadow-[0_14px_18px_rgba(0,0,0,0.65)] pointer-events-none select-none transition-transform duration-300 group-hover:-translate-y-2 group-hover:scale-110"
                            >
                              {/* Stationary A-frame stand */}
                              <path d="M50 44 L30 90 M50 44 L70 90" stroke="#e9d5ff" strokeWidth="4.5" strokeLinecap="round" />
                              <rect x="20" y="87" width="60" height="7" rx="3.5" fill="#fde047" stroke="#92400e" strokeWidth="1.5" />

                              {/* ONLY the wheel disk spins on hover! */}
                              <g className="wheel-disk-only">
                                <circle cx="50" cy="44" r="34" fill="#2e1065" stroke="#fbbf24" strokeWidth="5" />
                                <path d="M50 44 L50 10 A34 34 0 0 1 74 20 Z" fill="#ef4444" />
                                <path d="M50 44 L74 20 A34 34 0 0 1 84 44 Z" fill="#f59e0b" />
                                <path d="M50 44 L84 44 A34 34 0 0 1 74 68 Z" fill="#ec4899" />
                                <path d="M50 44 L74 68 A34 34 0 0 1 50 78 Z" fill="#10b981" />
                                <path d="M50 44 L50 78 A34 34 0 0 1 26 68 Z" fill="#a855f7" />
                                <path d="M50 44 L26 68 A34 34 0 0 1 16 44 Z" fill="#eab308" />
                                <path d="M50 44 L16 44 A34 34 0 0 1 26 20 Z" fill="#f43f5e" />
                                <path d="M50 44 L26 20 A34 34 0 0 1 50 10 Z" fill="#3b82f6" />
                                <circle cx="50" cy="44" r="34" fill="none" stroke="#fef08a" strokeWidth="2.5" />
                                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                                  const rad = (deg * Math.PI) / 180;
                                  return (
                                    <circle
                                      key={deg}
                                      cx={50 + Math.cos(rad) * 34}
                                      cy={44 + Math.sin(rad) * 34}
                                      r="2.4"
                                      fill="#ffffff"
                                    />
                                  );
                                })}
                              </g>

                              {/* Stationary center hub & top golden pointer */}
                              <circle cx="50" cy="44" r="8" fill="#fde047" stroke="#b45309" strokeWidth="2" />
                              <circle cx="50" cy="44" r="3" fill="#78350f" />
                              <polygon points="50,15 44,3 56,3" fill="#facc15" stroke="#92400e" strokeWidth="1.5" />
                            </svg>
                          ) : (
                            <img
                              src={game.icon3d}
                              alt={game.title}
                              loading="eager"
                              decoding="sync"
                              className={`icon-3d-base icon-fx-${game.id} relative z-10 w-20 h-20 sm:w-24 sm:h-24 object-contain sm:drop-shadow-[0_14px_18px_rgba(0,0,0,0.65)] pointer-events-none select-none`}
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          )}
                        </div>
                        {game.badge && (
                          <span
                            className={`z-pop-md text-[10px] font-black tracking-wider px-2.5 py-1 rounded-full border shadow-md ${isAvailable
                              ? game.badge === 'ONLINE'
                                ? 'bg-emerald-500/30 text-emerald-100 border-emerald-300/60'
                                : 'bg-amber-400/30 text-yellow-100 border-amber-200/60'
                              : 'bg-white/10 text-white/60 border-white/15'
                              }`}
                          >
                            {game.badge}
                          </span>
                        )}
                      </div>

                      {/* Title & Subtitle */}
                      <h2 className="z-pop-md text-lg font-extrabold text-white mb-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                        {game.title}
                      </h2>
                      <p className="z-pop-sm text-xs font-semibold text-amber-200/90 mb-2.5">
                        {game.subtitle}
                      </p>
                      <p className="text-xs text-white/75 leading-relaxed mb-4">{game.description}</p>
                    </div>

                    {/* Footer */}
                    <div className="z-pop-md pt-3 border-t border-white/15 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1 text-[11px] text-white/75 font-medium">
                        {isAvailable ? (
                          <Users className="w-3.5 h-3.5 text-amber-300" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-white/50" />
                        )}
                        {game.playersLabel}
                      </span>

                      {isAvailable ? (
                        <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 text-red-950 text-xs font-black border-b-[3px] border-amber-800 shadow-[0_6px_14px_rgba(245,158,11,0.45)] group-hover:brightness-110 transition-all">
                          <Play className="w-3 h-3 fill-current" />
                          <span>Chơi ngay</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 text-white/60 text-xs font-semibold">
                          Đang phát triển
                        </span>
                      )}
                    </div>
                  </Tilt3DCard>
                </div>
              );
            })}

            {/* Extensible slot hint */}
            {selectedCategory === 'all' && !searchQuery && (
              <div className="flex flex-col items-center justify-center text-center rounded-3xl border border-dashed border-amber-400/25 bg-white/[0.03] p-5 min-h-[210px]">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center mb-3">
                  <Plus className="w-5 h-5 text-amber-300" />
                </div>
                <p className="text-sm font-bold text-amber-200/90 mb-1">Thêm game mới dễ dàng</p>
                <p className="text-xs text-white/50 max-w-[220px]">
                  Đăng ký game mới trong <code className="text-amber-300/80">src/games/registry.ts</code> để mở rộng cho nhiều mùa Tết sau.
                </p>
              </div>
            )}
          </div>
          </>
        )}
      </section>
      <DailyCheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />
    </div>
  );
};

