import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  ArrowLeft,
  Coins,
  Users,
  Gift,
  RefreshCw,
  Megaphone,
  Save,
  RotateCcw,
  Gamepad2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  adminAdjustCoins,
  adminGiveBonusAll,
  adminResetCheckIn,
  fetchLeaderboard,
  fetchSiteSettings,
  saveSiteSettings,
  USER_INITIAL_COINS,
  type PlayerProfile,
  type SiteSettings,
} from '../services/playerService';
import { GAMES } from '../games/registry';
import { soundEffects } from '../games/tet/soundEffects';

export const AdminPage: React.FC = () => {
  const navigate = useNavigate();
  const { player, isAdmin, loading: authLoading } = useAuth();

  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({ announcement: '', disabledGameIds: [] });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [bonusAll, setBonusAll] = useState(2000);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    const [list, cfg] = await Promise.all([fetchLeaderboard(100), fetchSiteSettings()]);
    setPlayers(list);
    setSettings(cfg);
    setLoading(false);
  };

  useEffect(() => {
    if (isAdmin) {
      loadAll();
    }
  }, [isAdmin]);

  if (authLoading) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-amber-200 animate-pulse">
        Đang kiểm tra quyền Admin...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4 relative z-10">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center">
          <Shield className="w-8 h-8 text-rose-300" />
        </div>
        <h1 className="text-xl font-black text-amber-200">Khu Vực Dành Riêng Cho Admin</h1>
        <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
          {player.isGuest
            ? 'Bạn chưa đăng nhập Google.'
            : `Tài khoản ${player.email || player.displayName} chưa được cấp quyền admin trên Firestore.`}
        </p>
        <p className="text-[11px] text-amber-200/70 bg-black/40 border border-white/10 rounded-2xl p-3">
          Cách cấp quyền an toàn (không lộ email trong code/GitHub): mở{' '}
          <strong>Firebase Console → Firestore → tet_games_players → document UID của bạn</strong> và thêm trường{' '}
          <code className="text-emerald-300">role = &quot;admin&quot;</code>.
        </p>
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-400 text-red-950 font-black text-xs"
        >
          <ArrowLeft className="w-4 h-4" /> Về Trang Chủ
        </button>
      </div>
    );
  }

  const totalCoins = players.reduce((s, p) => s + p.coins, 0);
  const totalGames = players.reduce((s, p) => s + p.gamesPlayed, 0);
  const filtered = players.filter(
    (p) =>
      p.displayName.toLowerCase().includes(search.toLowerCase()) ||
      (p.email || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleGiveBonusAll = async () => {
    if (!players.length || !bonusAll) return;
    setBusyMsg('Đang phát lì xì toàn server...');
    await adminGiveBonusAll(
      players.map((p) => p.uid),
      bonusAll
    );
    soundEffects.playWin();
    setBusyMsg(`🎉 Đã phát ${bonusAll > 0 ? `+${bonusAll}` : bonusAll} xu cho ${players.length} người chơi!`);
    await loadAll();
  };

  const handleAdjust = async (u: PlayerProfile, nextAmount: number) => {
    setBusyMsg(`Đang cập nhật xu cho ${u.displayName}...`);
    await adminAdjustCoins(u.uid, nextAmount);
    soundEffects.playCoin();
    setPlayers((prev) =>
      prev.map((p) => (p.uid === u.uid ? { ...p, coins: Math.max(0, nextAmount) } : p))
    );
    setBusyMsg(`✅ Đã cập nhật ví ${u.displayName} → ${Math.max(0, nextAmount).toLocaleString('vi-VN')} xu`);
  };

  const handleResetCheckIn = async (u: PlayerProfile) => {
    await adminResetCheckIn(u.uid);
    setPlayers((prev) =>
      prev.map((p) => (p.uid === u.uid ? { ...p, lastCheckInDate: null, checkInStreak: 0 } : p))
    );
    setBusyMsg(`🔄 Đã reset điểm danh cho ${u.displayName}`);
  };

  const handleSaveSettings = async () => {
    setBusyMsg('Đang lưu cấu hình...');
    await saveSiteSettings(settings);
    soundEffects.playCoin();
    setBusyMsg('✅ Đã lưu thông báo & trạng thái game lên Firestore!');
  };

  const toggleGameDisabled = (gameId: string) => {
    setSettings((prev) => {
      const exists = prev.disabledGameIds.includes(gameId);
      return {
        ...prev,
        disabledGameIds: exists
          ? prev.disabledGameIds.filter((id) => id !== gameId)
          : [...prev.disabledGameIds, gameId],
      };
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 relative z-10 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold border border-white/15"
        >
          <ArrowLeft className="w-4 h-4 text-amber-300" /> Menu Game
        </button>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-black">
            <Shield className="w-3.5 h-3.5" /> Admin Panel
          </span>
          <button
            onClick={loadAll}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15"
            title="Tải lại"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {busyMsg && (
        <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-xs font-bold text-emerald-100">
          {busyMsg}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl bg-black/45 border border-amber-400/25 p-3.5 text-center">
          <Users className="w-5 h-5 text-emerald-300 mx-auto mb-1" />
          <p className="text-lg sm:text-2xl font-black text-white">{players.length}</p>
          <p className="text-[10px] sm:text-xs text-white/60">Người chơi</p>
        </div>
        <div className="rounded-2xl bg-black/45 border border-amber-400/25 p-3.5 text-center">
          <Coins className="w-5 h-5 text-yellow-300 mx-auto mb-1" />
          <p className="text-lg sm:text-2xl font-black text-amber-300">
            {totalCoins.toLocaleString('vi-VN')}
          </p>
          <p className="text-[10px] sm:text-xs text-white/60">Tổng xu</p>
        </div>
        <div className="rounded-2xl bg-black/45 border border-amber-400/25 p-3.5 text-center">
          <Gamepad2 className="w-5 h-5 text-pink-300 mx-auto mb-1" />
          <p className="text-lg sm:text-2xl font-black text-white">{totalGames}</p>
          <p className="text-[10px] sm:text-xs text-white/60">Lượt chơi</p>
        </div>
      </div>

      {/* Live Announcement & Game Toggles */}
      <section className="rounded-3xl bg-black/45 border border-amber-400/30 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-amber-200 flex items-center gap-2">
            <Megaphone className="w-4 h-4" /> Thông Báo & Bật / Tắt Game Realtime
          </h2>
          <button
            onClick={handleSaveSettings}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-400 text-red-950 text-xs font-black hover:bg-amber-300"
          >
            <Save className="w-3.5 h-3.5" /> Lưu
          </button>
        </div>

        <input
          value={settings.announcement}
          onChange={(e) => setSettings((s) => ({ ...s, announcement: e.target.value }))}
          placeholder="Nhập thông báo sự kiện chạy trên đầu trang (để trống để ẩn)..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs sm:text-sm text-white outline-none focus:border-amber-400"
        />

        <div className="flex flex-wrap gap-1.5">
          {GAMES.map((g) => {
            const disabled = settings.disabledGameIds.includes(g.id);
            return (
              <button
                key={g.id}
                onClick={() => toggleGameDisabled(g.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                  disabled
                    ? 'bg-rose-950/70 border-rose-500/40 text-rose-300 line-through'
                    : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                }`}
              >
                <span>{g.emoji}</span>
                <span>{g.title}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Give Bonus To All */}
      <section className="rounded-3xl bg-gradient-to-r from-red-950/80 to-amber-950/70 border border-amber-400/35 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-black text-amber-200 flex items-center gap-2">
            <Gift className="w-4 h-4" /> Phát Lì Xì Toàn Server
          </h2>
          <p className="text-[11px] text-white/65">Cộng xu ngay lập tức cho toàn bộ tài khoản Google.</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={bonusAll}
            onChange={(e) => setBonusAll(Number(e.target.value))}
            className="w-24 px-3 py-2 rounded-xl bg-black/50 border border-amber-400/35 text-xs font-black text-yellow-300 outline-none"
          />
          <button
            onClick={handleGiveBonusAll}
            className="px-4 py-2 rounded-full bg-amber-400 text-red-950 text-xs font-black hover:bg-amber-300"
          >
            Phát ngay
          </button>
        </div>
      </section>

      {/* Players List */}
      <section className="rounded-3xl bg-black/45 border border-amber-400/30 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-amber-200">Quản Lý Người Chơi</h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tên / email..."
            className="px-3 py-1.5 rounded-full bg-black/50 border border-white/15 text-xs text-white outline-none"
          />
        </div>

        <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
          {filtered.map((u) => (
            <div
              key={u.uid}
              className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-white/5 border border-white/10"
            >
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-white truncate">
                  {u.displayName}{' '}
                  {u.role === 'admin' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/25 text-amber-300 ml-1">
                      ADMIN
                    </span>
                  )}
                </p>
                <p className="text-[10px] text-white/50 truncate">
                  {u.email || u.uid} • {u.gamesPlayed} lượt • Streak {u.checkInStreak || 0}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-black text-amber-300 mr-1">
                  {u.coins.toLocaleString('vi-VN')} xu
                </span>
                <button
                  onClick={() => handleAdjust(u, u.coins + 1000)}
                  className="px-2 py-1 rounded-lg bg-emerald-500/25 text-emerald-200 text-[10px] font-bold"
                >
                  +1k
                </button>
                <button
                  onClick={() => handleAdjust(u, u.coins - 500)}
                  className="px-2 py-1 rounded-lg bg-rose-500/25 text-rose-200 text-[10px] font-bold"
                >
                  -500
                </button>
                <button
                  onClick={() => handleAdjust(u, USER_INITIAL_COINS)}
                  className="px-2 py-1 rounded-lg bg-amber-500/25 text-amber-200 text-[10px] font-bold"
                  title="Đặt lại 10.000 xu"
                >
                  10k
                </button>
                <button
                  onClick={() => handleResetCheckIn(u)}
                  className="p-1.5 rounded-lg bg-white/10 text-white/75 hover:text-white"
                  title="Reset điểm danh"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

