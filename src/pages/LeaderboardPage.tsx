import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Coins, RefreshCw, User as UserIcon } from 'lucide-react';
import { fetchLeaderboard, type PlayerProfile } from '../services/playerService';
import { useAuth } from '../hooks/useAuth';
import { SEASON_CONFIG } from '../config/season';

export const LeaderboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { isFirebaseConfigured, player, signInWithGoogle } = useAuth();
  const [entries, setEntries] = useState<PlayerProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const data = await fetchLeaderboard(20);
    setEntries(data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-5 sm:py-8 relative z-10 animate-fadeIn space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-semibold border border-white/15 transition-all"
        >
          <ArrowLeft className="w-4 h-4 text-amber-300" />
          <span>Menu Game</span>
        </button>

        <button
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 text-amber-200 text-xs font-bold transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="rounded-3xl border border-amber-400/25 bg-black/45 backdrop-blur-xl p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center text-red-950 shadow-lg">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-amber-200 font-serif-elegant">
              Bảng Xếp Hạng {SEASON_CONFIG.brandName}
            </h1>
            <p className="text-xs text-white/60">
              Top cao thủ {SEASON_CONFIG.seasonLabel} (đồng bộ từ Firestore)
            </p>
          </div>
        </div>

        {!isFirebaseConfigured ? (
          <div className="text-center py-10 px-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <p className="text-3xl">🔌</p>
            <p className="text-sm font-bold text-amber-200">Chưa kết nối Firebase</p>
            <p className="text-xs text-white/60 max-w-md mx-auto">
              Copy file <code className="text-amber-300">.env.example</code> thành{' '}
              <code className="text-amber-300">.env</code> và điền cấu hình Firebase (có thể dùng lại
              project của DuyYeuMan) để bật Google SSO và Bảng xếp hạng realtime.
            </p>
          </div>
        ) : loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 rounded-2xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
            <p className="text-3xl">🏆</p>
            <p className="text-sm font-bold text-amber-200">Chưa có người chơi trên bảng xếp hạng</p>
            {player.isGuest && (
              <button
                onClick={signInWithGoogle}
                className="px-4 py-2 rounded-full bg-amber-400 text-red-950 text-xs font-bold hover:bg-amber-300 transition-all"
              >
                Đăng nhập Google để ghi danh đầu tiên
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((item, idx) => {
              const rankEmoji = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
              const isMe = item.uid === player.uid;
              return (
                <div
                  key={item.uid}
                  className={`flex items-center justify-between gap-3 p-3 rounded-2xl border transition-all ${isMe
                      ? 'bg-amber-500/20 border-amber-400/50'
                      : 'bg-white/5 border-white/10 hover:bg-white/[0.08]'
                    }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 text-center text-sm font-black text-amber-300 shrink-0">
                      {rankEmoji}
                    </span>
                    {item.photoURL ? (
                      <img
                        src={item.photoURL}
                        alt={item.displayName}
                        className="w-9 h-9 rounded-full object-cover border border-amber-400/30 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
                        <UserIcon className="w-4 h-4 text-amber-200" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {item.displayName} {isMe && <span className="text-amber-300 text-xs">(Bạn)</span>}
                      </p>
                      <p className="text-[11px] text-white/50">{item.gamesPlayed} lượt chơi</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-amber-300 font-black text-sm shrink-0">
                    <Coins className="w-4 h-4 text-yellow-300" />
                    <span>{item.coins.toLocaleString('vi-VN')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

