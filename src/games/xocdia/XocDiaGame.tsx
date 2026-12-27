import React, { useState } from 'react';
import { showGameNotice } from '../../components/GameNoticePopup';
import { Coins, Gift, LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { soundEffects } from '../tet/soundEffects';
import { DailyCheckInModal } from '../../components/DailyCheckInModal';

type BetKey = 'chan' | 'le' | '4do' | '4trang' | '3do' | '3trang';

const BET_OPTIONS: { key: BetKey; label: string; odds: number; sub: string }[] = [
  { key: 'chan', label: 'CHẴN', odds: 1, sub: '0, 2, 4 Đỏ • 1:1' },
  { key: 'le', label: 'LẺ', odds: 1, sub: '1, 3 Đỏ • 1:1' },
  { key: '3do', label: '3 ĐỎ', odds: 3, sub: '1:3' },
  { key: '3trang', label: '3 TRẮNG', odds: 3, sub: '1:3' },
  { key: '4do', label: 'TỨ TỬ ĐỎ', odds: 10, sub: '1:10' },
  { key: '4trang', label: 'TỨ TỬ TRẮNG', odds: 10, sub: '1:10' },
];

const CHIPS = [50, 100, 200, 500];

export const XocDiaGame: React.FC = () => {
  const { player, updateCoins, hasCheckedInToday, nextCheckInReward, signInWithGoogle } = useAuth();
  const [chip, setChip] = useState(100);
  const [bets, setBets] = useState<Partial<Record<BetKey, number>>>({});
  const [coinsResult, setCoinsResult] = useState<('red' | 'white')[]>(['red', 'white', 'red', 'white']);
  const [status, setStatus] = useState<'idle' | 'shaking' | 'open'>('idle');
  const [resultText, setResultText] = useState<string | null>(null);
  const [history, setHistory] = useState<('C' | 'L')[]>([]);
  const [checkInOpen, setCheckInOpen] = useState(false);

  const totalBet = (Object.values(bets) as number[]).reduce((a, b) => a + (b || 0), 0);
  const isOutOfCoins = player.coins < 50 && totalBet === 0;

  const placeBet = (key: BetKey) => {
    if (status === 'shaking') return;
    if (player.coins < chip) {
      showGameNotice(
        player.isGuest ? 'Hết xu! F5 để nhận lại 500 xu hoặc đăng nhập Google.' : 'Không đủ xu!',
        'error',
        'Không đủ xu'
      );
      return;
    }
    soundEffects.playCoin();
    updateCoins(-chip);
    setBets((prev) => ({ ...prev, [key]: (prev[key] || 0) + chip }));
    if (status === 'open') {
      setStatus('idle');
      setResultText(null);
    }
  };

  const clearBets = () => {
    if (status === 'shaking' || totalBet === 0) return;
    updateCoins(totalBet);
    setBets({});
    soundEffects.playCoin();
  };

  const handleShake = () => {
    if (status === 'shaking') return;
    setStatus('shaking');
    setResultText(null);
    soundEffects.playDiceShake(1600);

    setTimeout(() => {
      const next: ('red' | 'white')[] = Array.from({ length: 4 }, () =>
        Math.random() < 0.5 ? 'red' : 'white'
      );
      setCoinsResult(next);
      setStatus('open');
      soundEffects.playOpenBowl();

      const redCount = next.filter((c) => c === 'red').length;
      const isEven = redCount % 2 === 0;
      setHistory((h) => [isEven ? 'C' : 'L', ...h].slice(0, 10));

      let totalReturn = 0;
      const wins: string[] = [];

      BET_OPTIONS.forEach((opt) => {
        const wager = bets[opt.key] || 0;
        if (!wager) return;
        const hit =
          (opt.key === 'chan' && isEven) ||
          (opt.key === 'le' && !isEven) ||
          (opt.key === '3do' && redCount === 3) ||
          (opt.key === '3trang' && redCount === 1) ||
          (opt.key === '4do' && redCount === 4) ||
          (opt.key === '4trang' && redCount === 0);

        if (hit) {
          const ret = wager + wager * opt.odds;
          totalReturn += ret;
          wins.push(`${opt.label} (+${wager * opt.odds})`);
        }
      });

      if (totalReturn > 0) {
        updateCoins(totalReturn);
        soundEffects.playWin();
        setResultText(
          `🎉 Ra ${redCount} Đỏ ${4 - redCount} Trắng (${isEven ? 'CHẴN' : 'LẺ'})! Trúng: ${wins.join(', ')}`
        );
      } else if (totalBet > 0) {
        setResultText(
          `😢 Ra ${redCount} Đỏ ${4 - redCount} Trắng (${isEven ? 'CHẴN' : 'LẺ'}). Mất ${totalBet} xu.`
        );
      } else {
        setResultText(`✨ Kết quả: ${redCount} Đỏ ${4 - redCount} Trắng (${isEven ? 'CHẴN' : 'LẺ'})`);
      }
      setBets({});
    }, 1600);
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-2 sm:space-y-4">
      <div className="flex items-center justify-between gap-2 bg-red-950/75 px-3 py-1.5 sm:p-3 rounded-2xl border border-amber-500/30">
        <p className="text-[11px] sm:text-xs font-bold text-amber-200/90">4 đồng xu • Đỏ & Trắng</p>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 px-2.5 py-0.5 sm:py-1 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-300 font-extrabold text-xs sm:text-sm">
            <Coins size={14} />
            <span>{player.coins.toLocaleString('vi-VN')}</span>
          </div>
          {!player.isGuest && !hasCheckedInToday && (
            <button
              onClick={() => setCheckInOpen(true)}
              className="flex items-center gap-1 text-[10px] bg-amber-400 text-red-950 font-bold px-2 py-0.5 rounded-xl"
            >
              <Gift size={11} /> +{nextCheckInReward}
            </button>
          )}
        </div>
      </div>

      {/* Bowl & Coins */}
      <div className="rounded-3xl border-2 border-amber-500/40 bg-gradient-to-b from-red-900/75 via-[#26050a] to-[#120104] p-3 sm:p-6 text-center space-y-2.5 sm:space-y-4 shadow-2xl">
        <div className="relative mx-auto w-44 h-24 sm:w-56 sm:h-32 rounded-[50%] border-4 border-amber-400/70 bg-gradient-to-b from-amber-950 to-black flex items-center justify-center shadow-inner">
          {status === 'shaking' ? (
            <div className="w-32 h-20 sm:w-40 sm:h-28 rounded-[50%] bg-gradient-to-b from-amber-200 via-amber-500 to-amber-800 border-2 border-yellow-100 shadow-2xl flex items-center justify-center animate-bounce">
              <span className="text-red-950 font-black text-xs sm:text-sm">ĐANG XÓC...</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              {coinsResult.map((c, idx) => (
                <div
                  key={idx}
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 shadow-lg flex items-center justify-center font-black text-[10px] sm:text-xs transition-all ${c === 'red'
                      ? 'bg-gradient-to-br from-rose-400 to-red-700 border-amber-200 text-white'
                      : 'bg-gradient-to-br from-white to-stone-200 border-amber-400 text-red-900'
                    }`}
                >
                  {c === 'red' ? 'ĐỎ' : 'TR'}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* History dots */}
        {history.length > 0 && (
          <div className="flex items-center justify-center gap-1.5">
            {history.map((h, i) => (
              <span
                key={i}
                className={`w-6 h-6 rounded-full text-[10px] font-black flex items-center justify-center border ${h === 'C'
                    ? 'bg-red-500/80 text-white border-red-300'
                    : 'bg-white/90 text-red-950 border-amber-300'
                  }`}
              >
                {h}
              </span>
            ))}
          </div>
        )}

        {resultText && (
          <div className="p-3 rounded-2xl bg-black/50 border border-amber-400/40 text-xs sm:text-sm font-bold text-amber-200 animate-fadeIn">
            {resultText}
          </div>
        )}

        {isOutOfCoins && (
          <div className="p-3 rounded-2xl bg-rose-950/80 border border-rose-400/40 text-xs text-rose-100 space-y-2">
            {player.isGuest ? (
              <>
                <p>Hết xu (Chế độ Khách)! Nhấn <strong>F5</strong> để chơi lại.</p>
                <button
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-white text-gray-900 font-bold"
                >
                  <LogIn size={13} className="text-red-600" /> Đăng nhập Google
                </button>
              </>
            ) : (
              <p>Hết xu rồi! Quay lại điểm danh mỗi ngày nhé.</p>
            )}
          </div>
        )}

        {/* Bet chips */}
        <div className="flex justify-center gap-1.5 flex-wrap">
          {CHIPS.map((c) => (
            <button
              key={c}
              onClick={() => setChip(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-black border ${chip === c ? 'bg-amber-400 text-red-950 border-yellow-100' : 'bg-black/40 text-amber-200 border-white/15'
                }`}
            >
              +{c}
            </button>
          ))}
        </div>

        {/* Bet board */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2.5">
          {BET_OPTIONS.map((opt) => {
            const placed = bets[opt.key] || 0;
            return (
              <button
                key={opt.key}
                onClick={() => placeBet(opt.key)}
                disabled={status === 'shaking' || (player.coins < chip && placed === 0)}
                className={`relative p-2 sm:p-3 rounded-2xl border transition-all active:scale-95 ${placed > 0
                    ? 'bg-amber-500/25 border-amber-300 shadow-lg'
                    : 'bg-black/35 border-white/15 hover:border-amber-400/50'
                  }`}
              >
                <p className="text-xs sm:text-sm font-black text-white">{opt.label}</p>
                <p className="text-[10px] text-amber-200/75">{opt.sub}</p>
                {placed > 0 && (
                  <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-amber-400 text-red-950 text-[10px] font-black shadow">
                    {placed}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex justify-center gap-2 sm:gap-3">
          <button
            onClick={handleShake}
            disabled={status === 'shaking' || isOutOfCoins}
            className="inline-flex items-center gap-1.5 px-6 py-2 sm:px-8 sm:py-3 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-xs sm:text-sm shadow-lg active:scale-95 disabled:opacity-40"
          >
            <Sparkles size={15} />
            {status === 'shaking' ? 'Đang xóc...' : 'Xóc Đĩa & Mở Bát'}
          </button>
          {totalBet > 0 && status !== 'shaking' && (
            <button
              onClick={clearBets}
              className="px-3.5 py-2 sm:px-4 sm:py-3 rounded-full bg-white/10 text-xs font-bold border border-white/20"
            >
              Hủy cược
            </button>
          )}
        </div>
      </div>

      <DailyCheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />
    </div>
  );
};

export default XocDiaGame;
