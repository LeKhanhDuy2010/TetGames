import React, { useState } from 'react';
import { showGameNotice } from '../../components/GameNoticePopup';
import { Coins, Gift, LogIn, RefreshCw, PartyPopper } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { soundEffects } from '../tet/soundEffects';
import { DailyCheckInModal } from '../../components/DailyCheckInModal';

const COST_PER_PICK = 100;

interface CoinEnvelope {
  id: number;
  label: string;
  amount: number;
  wish: string;
  tier: 'jackpot' | 'big' | 'normal' | 'small' | 'zero';
}

const FUN_DARES = [
  '🎤 Hát 1 câu nhạc Xuân bất kỳ ngay bây giờ!',
  '🧧 Lì xì tinh thần: Gửi 1 lời chúc siêu ngọt cho người ngồi bên cạnh.',
  '📸 Chụp ngay 1 tấm selfie tạo dáng thật ngầu cùng mọi người!',
  '😂 Kể 1 kỷ niệm "dở khóc dở cười" nhất của năm vừa qua.',
  '💪 Làm 10 cái squat chào năm mới thật khỏe mạnh!',
  '🍹 Uống 1 ngụm nước / trà chúc mừng năm mới Vạn Sự Như Ý!',
  '🎵 Bắt trend nhảy 1 động tác TikTok trong 5 giây!',
  '🌟 Nói ra 3 điều ước lớn nhất của bạn trong năm 2027!',
  '👏 Làm "Chủ Tịch": Cả bàn đồng thanh vỗ tay khen bạn 5 giây!',
];

const REWARD_POOL: Omit<CoinEnvelope, 'id'>[] = [
  { label: 'JACKPOT x5!', amount: 500, wish: 'Đại cát đại lợi — Tiền vô như nước! 🎉', tier: 'jackpot' },
  { label: 'x3 LỘC LỚN', amount: 300, wish: 'Tấn tài tấn lộc cả năm!', tier: 'big' },
  { label: 'x2 NHÂN ĐÔI', amount: 200, wish: 'Song hỷ lâm môn!', tier: 'big' },
  { label: 'x1.5 PHÁT TÀI', amount: 150, wish: 'Lộc xuân nảy nở!', tier: 'normal' },
  { label: 'x1 HÒA VỐN', amount: 100, wish: 'An khang thịnh vượng!', tier: 'normal' },
  { label: 'x1 HÒA VỐN', amount: 100, wish: 'Vạn sự bình an!', tier: 'normal' },
  { label: 'x0.5 CHÚC MAY', amount: 50, wish: 'Còn thở là còn gỡ!', tier: 'small' },
  { label: 'x0.5 LỘC NHỎ', amount: 50, wish: 'Của ít lòng nhiều nha!', tier: 'small' },
  { label: 'CHÚC MAY MẮN', amount: 0, wish: 'Thương nhau là chính, xu là phụ! 😄', tier: 'zero' },
];

function shuffleEnvelopes(): CoinEnvelope[] {
  const arr = REWARD_POOL.map((item, idx) => ({ ...item, id: idx }));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shuffleDares(): string[] {
  const arr = [...FUN_DARES];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const BocLiXiGame: React.FC = () => {
  const { player, updateCoins, hasCheckedInToday, nextCheckInReward, signInWithGoogle } = useAuth();
  const coins = player.coins;

  const [mode, setMode] = useState<'coins' | 'party'>('coins');
  const [envelopes, setEnvelopes] = useState<CoinEnvelope[]>(() => shuffleEnvelopes());
  const [dares, setDares] = useState<string[]>(() => shuffleDares());
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [checkInOpen, setCheckInOpen] = useState(false);

  const isOutOfCoins = mode === 'coins' && pickedIndex === null && coins < COST_PER_PICK;

  const handlePickEnvelope = (index: number) => {
    if (pickedIndex !== null) return;

    if (mode === 'coins') {
      if (coins < COST_PER_PICK) {
        if (player.isGuest) {
          showGameNotice('Bạn không đủ 100 xu! F5 để nhận lại 500 xu hoặc đăng nhập Google nhận 10.000 xu.', 'error', 'Không đủ xu');
        } else {
          showGameNotice('Bạn không đủ 100 xu! Hãy điểm danh nhận thưởng mỗi ngày.', 'error', 'Không đủ xu');
        }
        return;
      }

      const chosen = envelopes[index];
      updateCoins(-COST_PER_PICK + chosen.amount);
      setPickedIndex(index);

      if (chosen.amount >= 200) {
        soundEffects.playWin();
      } else if (chosen.amount > 0) {
        soundEffects.playCoin();
      } else {
        soundEffects.play('click');
      }
    } else {
      soundEffects.playOpenBowl();
      setPickedIndex(index);
    }
  };

  const handleReset = () => {
    soundEffects.play('click');
    setPickedIndex(null);
    if (mode === 'coins') {
      setEnvelopes(shuffleEnvelopes());
    } else {
      setDares(shuffleDares());
    }
  };

  const pickedCoinEnv = mode === 'coins' && pickedIndex !== null ? envelopes[pickedIndex] : null;
  const pickedDare = mode === 'party' && pickedIndex !== null ? dares[pickedIndex] : null;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-2 sm:space-y-4">
      {/* Header & Mode Switch */}
      <div className="flex items-center justify-between gap-1.5 bg-red-950/80 md:backdrop-blur-md p-1.5 sm:p-3 rounded-2xl border border-amber-500/30">
        <div className="flex gap-1 bg-black/40 p-0.5 sm:p-1 rounded-xl">
          <button
            onClick={() => {
              setMode('coins');
              setPickedIndex(null);
              setEnvelopes(shuffleEnvelopes());
            }}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${mode === 'coins' ? 'bg-amber-500 text-red-950 shadow' : 'text-amber-200/70 hover:text-white'
              }`}
          >
            💰 Lì Xì (100)
          </button>
          <button
            onClick={() => {
              setMode('party');
              setPickedIndex(null);
              setDares(shuffleDares());
            }}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${mode === 'party' ? 'bg-pink-500 text-white shadow' : 'text-pink-200/70 hover:text-white'
              }`}
          >
            🎉 Thử Thách
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-300 font-extrabold text-xs sm:text-sm">
            <Coins size={14} className="text-amber-400" />
            <span>{coins.toLocaleString('vi-VN')}</span>
          </div>
          {!player.isGuest && !hasCheckedInToday && (
            <button
              onClick={() => setCheckInOpen(true)}
              className="flex items-center gap-1 text-[10px] bg-amber-400 text-red-950 font-bold px-2 py-1 rounded-xl shadow"
            >
              <Gift size={11} /> +{nextCheckInReward}
            </button>
          )}
        </div>
      </div>

      {/* Main Board */}
      <div className="rounded-3xl border-2 border-amber-500/40 bg-gradient-to-b from-[#4c0610] via-[#2c0309] to-[#170104] p-3 sm:p-6 shadow-2xl space-y-2.5 sm:space-y-4">
        <div className="text-center space-y-0.5">
          <h2 className="hidden sm:block text-xl font-black text-amber-200 font-serif-elegant">
            {mode === 'coins' ? '🧧 Bốc Lì Xì Bí Ẩn' : '🎊 Bốc Thử Thách Đầu Xuân'}
          </h2>
          <p className="text-[11px] sm:text-xs text-amber-100/75">
            {pickedIndex === null
              ? mode === 'coins'
                ? `Chọn 1 trong 9 bao (${COST_PER_PICK} xu) — Trúng tối đa x5!`
                : 'Chọn 1 bao bất kỳ để mở thử thách vui!'
              : 'Đã mở hết — bấm Chơi Lại để xáo mới!'}
          </p>
        </div>

        {/* Out of coins notice */}
        {isOutOfCoins && (
          <div className="p-3.5 rounded-2xl bg-rose-950/85 border border-rose-400/40 text-center text-xs sm:text-sm text-rose-100 space-y-2">
            {player.isGuest ? (
              <>
                <p>😢 Bạn không đủ 100 xu (Chế độ Khách)! Nhấn <strong>F5</strong> để nhận lại 500 xu.</p>
                <button
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-gray-900 font-bold text-xs shadow"
                >
                  <LogIn size={13} className="text-red-600" /> Đăng nhập Google nhận 10.000 xu
                </button>
              </>
            ) : (
              <>
                <p>😢 Bạn không đủ 100 xu!</p>
                {!hasCheckedInToday ? (
                  <button
                    onClick={() => setCheckInOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-400 text-red-950 font-black text-xs"
                  >
                    <Gift size={13} /> Điểm danh nhận +{nextCheckInReward} xu
                  </button>
                ) : (
                  <p className="text-xs text-amber-200/75">
                    Chuyển sang tab <strong>Thử Thách (Miễn phí)</strong> hoặc quay lại ngày mai nhận lì xì nhé!
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* 3x3 Envelope Grid */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 max-w-md mx-auto">
          {Array.from({ length: 9 }).map((_, idx) => {
            const isPicked = pickedIndex === idx;
            const revealed = pickedIndex !== null;
            const env = envelopes[idx];

            return (
              <button
                key={idx}
                onClick={() => handlePickEnvelope(idx)}
                disabled={revealed || isOutOfCoins}
                className={`relative aspect-[3/4] rounded-2xl border-2 p-2 flex flex-col items-center justify-center text-center transition-all duration-300 ${!revealed
                  ? 'bg-gradient-to-b from-red-600 via-red-700 to-rose-900 border-amber-400/70 hover:-translate-y-1 hover:border-yellow-200 hover:shadow-[0_10px_25px_rgba(245,158,11,0.35)] active:scale-95 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed'
                  : isPicked
                    ? mode === 'coins' && env.tier === 'jackpot'
                      ? 'bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 border-white text-red-950 scale-105 shadow-[0_0_30px_rgba(251,191,36,0.8)]'
                      : 'bg-gradient-to-b from-amber-300 to-amber-500 border-yellow-100 text-red-950 scale-105 shadow-xl'
                    : 'bg-black/45 border-white/15 text-white/65 opacity-70'
                  }`}
              >
                {!revealed ? (
                  <>
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-amber-400/25 border border-amber-300/70 flex items-center justify-center text-lg sm:text-xl mb-1.5 shadow-inner">
                      福
                    </div>
                    <span className="text-[10px] sm:text-xs font-bold text-amber-200">
                      Bao #{idx + 1}
                    </span>
                  </>
                ) : mode === 'coins' ? (
                  <>
                    <span className="text-lg sm:text-xl mb-1">
                      {env.tier === 'jackpot' ? '🏆' : env.amount >= 200 ? '💎' : env.amount > 0 ? '🪙' : '🌸'}
                    </span>
                    <span className="text-[11px] sm:text-sm font-black leading-tight">
                      {env.amount > 0 ? `${env.amount} xu` : '0 xu'}
                    </span>
                    <span className="text-[9px] font-bold opacity-80 mt-0.5">{env.label}</span>
                  </>
                ) : (
                  <>
                    <PartyPopper className="w-5 h-5 mb-1" />
                    <span className="text-[10px] font-bold leading-snug line-clamp-4">
                      {isPicked ? 'ĐÃ CHỌN' : `Thử thách #${idx + 1}`}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* Result Box */}
        {pickedCoinEnv && (
          <div className="p-4 rounded-2xl bg-black/50 border border-amber-400/40 text-center space-y-1 animate-fadeIn">
            <p className="text-base sm:text-lg font-black text-amber-300">
              {pickedCoinEnv.amount >= COST_PER_PICK
                ? `🎉 Trúng ${pickedCoinEnv.amount} xu (${pickedCoinEnv.amount - COST_PER_PICK >= 0 ? '+' : ''}${pickedCoinEnv.amount - COST_PER_PICK} xu)!`
                : `🧧 Mở được ${pickedCoinEnv.amount} xu (${pickedCoinEnv.amount - COST_PER_PICK} xu)`}
            </p>
            <p className="text-xs sm:text-sm text-amber-100/85">{pickedCoinEnv.wish}</p>
          </div>
        )}

        {pickedDare && (
          <div className="p-4 rounded-2xl bg-pink-950/60 border border-pink-400/40 text-center space-y-1 animate-fadeIn">
            <p className="text-xs font-bold uppercase text-pink-300">Nhiệm vụ của bạn</p>
            <p className="text-sm sm:text-base font-black text-white">{pickedDare}</p>
          </div>
        )}

        {pickedIndex !== null && (
          <div className="flex justify-center">
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-lg hover:brightness-110 active:scale-95 transition-all"
            >
              <RefreshCw size={16} />
              <span>Xáo bao & Chơi lại</span>
            </button>
          </div>
        )}
      </div>

      <DailyCheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />
    </div>
  );
};

export default BocLiXiGame;

