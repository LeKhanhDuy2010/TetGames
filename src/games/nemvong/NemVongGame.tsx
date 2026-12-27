import React, { useEffect, useRef, useState } from 'react';
import { showGameNotice } from '../../components/GameNoticePopup';
import { Coins, Gift, LogIn, Target } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { soundEffects } from '../tet/soundEffects';
import { DailyCheckInModal } from '../../components/DailyCheckInModal';

const COST_PER_TOSS = 50;

const PRIZES = [
  { id: 'goat', emoji: '🐐', label: 'Đinh Mùi x5', reward: 250, min: 42, max: 58 },
  { id: 'gold', emoji: '🪙', label: 'Vàng Mai x3', reward: 150, min: 22, max: 42 },
  { id: 'lixi', emoji: '🧧', label: 'Lì Xì x3', reward: 150, min: 58, max: 78 },
  { id: 'flower', emoji: '🌸', label: 'Hoa Đào x1.5', reward: 75, min: 6, max: 22 },
  { id: 'lantern', emoji: '🏮', label: 'Lồng Đèn x1.5', reward: 75, min: 78, max: 94 },
];

export const NemVongGame: React.FC = () => {
  const { player, updateCoins, hasCheckedInToday, nextCheckInReward, signInWithGoogle } = useAuth();
  const [pos, setPos] = useState(50); // 0..100 moving marker
  const [dir, setDir] = useState(1);
  const [isTossing, setIsTossing] = useState(false);
  const [lastMsg, setLastMsg] = useState<string | null>(null);
  const [checkInOpen, setCheckInOpen] = useState(false);

  const posRef = useRef(50);
  const dirRef = useRef(1);

  useEffect(() => {
    if (isTossing) return;
    const id = window.setInterval(() => {
      let next = posRef.current + dirRef.current * 2.4;
      if (next >= 96) {
        next = 96;
        dirRef.current = -1;
        setDir(-1);
      } else if (next <= 4) {
        next = 4;
        dirRef.current = 1;
        setDir(1);
      }
      posRef.current = next;
      setPos(next);
    }, 28);
    return () => window.clearInterval(id);
  }, [isTossing, dir]);

  const handleToss = () => {
    if (isTossing) return;
    if (player.coins < COST_PER_TOSS) {
      showGameNotice(
        player.isGuest ? 'Hết xu! F5 để nhận lại 500 xu hoặc đăng nhập Google.' : 'Không đủ 50 xu!',
        'error',
        'Không đủ xu'
      );
      return;
    }

    soundEffects.playWhoosh();
    updateCoins(-COST_PER_TOSS);
    setIsTossing(true);
    const landed = posRef.current;

    setTimeout(() => {
      const prize = PRIZES.find((p) => landed >= p.min && landed <= p.max);
      if (prize) {
        updateCoins(prize.reward);
        soundEffects.playWin();
        setLastMsg(`🎯 Trúng ${prize.emoji} ${prize.label}! Nhận +${prize.reward} xu (lãi +${prize.reward - COST_PER_TOSS})`);
      } else {
        soundEffects.play('click');
        setLastMsg('😅 Hụt ra ngoài mép rồi! Thử căn đúng giữa nha.');
      }
      setTimeout(() => setIsTossing(false), 450);
    }, 520);
  };

  const isOut = player.coins < COST_PER_TOSS;

  return (
    <div className="w-full max-w-xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-red-950/60 p-3.5 rounded-2xl border border-amber-500/30">
        <div>
          <h2 className="text-sm sm:text-base font-black text-amber-200">🎯 Ném Vòng Hội Xuân</h2>
          <p className="text-[11px] text-white/60">Canh chuẩn ô Linh Vật Đinh Mùi để ăn x5!</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-300 font-extrabold text-sm">
            <Coins size={16} />
            <span>{player.coins.toLocaleString('vi-VN')} xu</span>
          </div>
          {!player.isGuest && !hasCheckedInToday && (
            <button
              onClick={() => setCheckInOpen(true)}
              className="flex items-center gap-1 text-[11px] bg-amber-400 text-red-950 font-bold px-2.5 py-1 rounded-xl"
            >
              <Gift size={12} /> +{nextCheckInReward}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-3xl border-2 border-amber-500/40 bg-gradient-to-b from-[#4f0b15] via-[#2b050b] to-[#140205] p-3.5 sm:p-6 shadow-2xl space-y-3 sm:space-y-5 text-center">
        {/* Prize Bar */}
        <div className="relative h-20 sm:h-24 rounded-2xl bg-black/45 border border-amber-400/25 overflow-hidden flex items-center">
          <div className="w-full h-full grid grid-cols-5 items-center text-center px-1">
            {PRIZES.map((p) => (
              <div
                key={p.id}
                className={`h-full flex flex-col items-center justify-center border-x border-white/5 ${p.id === 'goat' ? 'bg-amber-400/20' : ''
                  }`}
              >
                <span className="text-2xl sm:text-3xl">{p.emoji}</span>
                <span className="text-[10px] font-black text-amber-200 mt-1">
                  +{p.reward}
                </span>
              </div>
            ))}
          </div>

          {/* Moving Ring */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none transition-transform duration-300"
            style={{ left: `${pos}%` }}
          >
            <div
              className={`w-12 h-12 rounded-full border-[5px] border-yellow-300 shadow-[0_0_20px_rgba(253,224,71,0.85)] ${isTossing ? 'scale-75 border-emerald-300' : 'scale-100'
                }`}
            />
          </div>
        </div>

        {lastMsg && (
          <div className="p-3 rounded-2xl bg-black/50 border border-amber-400/40 text-xs sm:text-sm font-bold text-amber-200 animate-fadeIn">
            {lastMsg}
          </div>
        )}

        {isOut && (
          <div className="p-3 rounded-2xl bg-rose-950/80 border border-rose-400/40 text-xs text-rose-100 space-y-2">
            {player.isGuest ? (
              <>
                <p>Hết xu (Chế độ Khách)! Nhấn <strong>F5</strong> để nhận lại 500 xu.</p>
                <button
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-white text-gray-900 font-bold"
                >
                  <LogIn size={13} className="text-red-600" /> Đăng nhập Google
                </button>
              </>
            ) : (
              <p>Hết xu rồi! Điểm danh nhận lì xì mỗi ngày nha.</p>
            )}
          </div>
        )}

        <button
          onClick={handleToss}
          disabled={isTossing || isOut}
          className="inline-flex items-center gap-2 px-8 py-3 sm:px-10 sm:py-4 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-red-950 font-black text-sm sm:text-base uppercase shadow-xl hover:brightness-110 active:scale-95 transition-all disabled:opacity-40"
        >
          <Target size={20} />
          {isTossing ? 'Đang ném...' : `Ném vòng (${COST_PER_TOSS} xu)`}
        </button>
      </div>

      <DailyCheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />
    </div>
  );
};

export default NemVongGame;
