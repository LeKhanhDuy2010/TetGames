import React, { useState } from 'react';
import { Dices, RefreshCw, Trophy } from 'lucide-react';
import { soundEffects } from '../tet/soundEffects';

const TRACK_LEN = 20;

interface HorsePlayer {
  id: number;
  name: string;
  emoji: string;
  color: string;
  pos: number; // 0 = start, 20 = finish
}

const DEFAULT_HORSES: HorsePlayer[] = [
  { id: 0, name: 'Đỏ', emoji: '🐎', color: 'bg-red-500 border-red-200 text-white', pos: 0 },
  { id: 1, name: 'Vàng', emoji: '🦄', color: 'bg-amber-400 border-yellow-100 text-red-950', pos: 0 },
  { id: 2, name: 'Xanh', emoji: '🦓', color: 'bg-emerald-500 border-emerald-200 text-emerald-950', pos: 0 },
  { id: 3, name: 'Tím', emoji: '🐐', color: 'bg-purple-500 border-purple-200 text-white', pos: 0 },
];

export const CaNguaGame: React.FC = () => {
  const [horses, setHorses] = useState<HorsePlayer[]>(DEFAULT_HORSES);
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [message, setMessage] = useState('Chuyền tay tung xúc xắc đua về đích (20 bước)!');
  const [winner, setWinner] = useState<HorsePlayer | null>(null);

  const handleRoll = () => {
    if (rolling || winner) return;
    setRolling(true);
    soundEffects.playDiceShake(650);

    setTimeout(() => {
      const rolled = Math.floor(Math.random() * 6) + 1;
      setDice(rolled);
      setRolling(false);
      soundEffects.playOpenBowl();

      setHorses((prev) => {
        const next = prev.map((h) => ({ ...h }));
        const current = next[turn];
        const targetPos = Math.min(TRACK_LEN, current.pos + rolled);
        current.pos = targetPos;

        // Kick opponent back 3 steps if landing on exact same spot!
        let kickedName = '';
        if (targetPos > 0 && targetPos < TRACK_LEN) {
          next.forEach((other) => {
            if (other.id !== current.id && other.pos === targetPos) {
              other.pos = Math.max(0, other.pos - 3);
              kickedName = other.name;
            }
          });
        }

        if (targetPos >= TRACK_LEN) {
          setWinner(current);
          soundEffects.playWin();
          setMessage(`🏆 Đội ${current.name} (${current.emoji}) tung được ${rolled} và về đích đầu tiên!`);
        } else if (kickedName) {
          setMessage(`💥 Đội ${current.name} tung ${rolled}, ĐÁ đội ${kickedName} lùi 3 bước!`);
        } else {
          setMessage(`🎲 Đội ${current.name} tung được ${rolled} → ô ${targetPos}/${TRACK_LEN}`);
        }
        return next;
      });

      if (!winner) {
        setTurn((t) => (t + 1) % horses.length);
      }
    }, 650);
  };

  const handleReset = () => {
    setHorses(DEFAULT_HORSES.map((h) => ({ ...h, pos: 0 })));
    setTurn(0);
    setDice(null);
    setWinner(null);
    setMessage('Bắt đầu ván mới! Đội Đỏ đi trước.');
  };

  const activeHorse = horses[turn];

  return (
    <div className="w-full max-w-2xl mx-auto space-y-2 sm:space-y-4">
      <div className="flex items-center justify-between gap-2 bg-red-950/75 px-3 py-1.5 sm:p-3 rounded-2xl border border-amber-500/30">
        <p className="text-[11px] sm:text-xs font-bold text-amber-200/90 truncate">
          Đụng ô là đá lùi 3 bước!
        </p>
        <button
          onClick={handleReset}
          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] sm:text-xs font-bold border border-white/15"
        >
          <RefreshCw size={12} /> Chơi lại
        </button>
      </div>

      <div className="rounded-3xl border-2 border-amber-400/35 bg-gradient-to-b from-emerald-950 via-[#0e2a1f] to-[#081912] p-3 sm:p-6 shadow-2xl space-y-2.5 sm:space-y-4">
        {winner && (
          <div className="p-2.5 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 text-red-950 text-center text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-lg animate-fadeIn">
            <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>CHÚC MỪNG ĐỘI {winner.name.toUpperCase()} VÔ ĐỊCH! 🎉</span>
          </div>
        )}

        {/* Lanes */}
        <div className="space-y-2 sm:space-y-3">
          {horses.map((h) => {
            const pct = (h.pos / TRACK_LEN) * 100;
            return (
              <div key={h.id} className="space-y-0.5 sm:space-y-1">
                <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold">
                  <span className="flex items-center gap-1">
                    <span>{h.emoji}</span>
                    <span>Đội {h.name}</span>
                  </span>
                  <span className="text-amber-300">{h.pos} / {TRACK_LEN}</span>
                </div>
                <div className="relative h-7 sm:h-9 rounded-full bg-black/45 border border-white/15 overflow-hidden px-1">
                  <div
                    className={`h-full rounded-full transition-all duration-500 flex items-center justify-end pr-1.5 ${h.color}`}
                    style={{ width: `${Math.max(12, pct)}%` }}
                  >
                    <span className="text-sm sm:text-lg leading-none">{h.emoji}</span>
                  </div>
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-black text-white/35">
                    🏁
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] sm:text-sm font-bold text-center text-amber-200 bg-black/40 rounded-2xl p-2 sm:p-3 border border-white/10">
          {message}
        </p>

        <div className="flex items-center justify-center gap-3">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-white text-red-950 flex items-center justify-center text-2xl sm:text-3xl font-black shadow-xl border-4 border-amber-400 shrink-0">
            {rolling ? '🎲' : dice ?? '?'}
          </div>
          <button
            onClick={handleRoll}
            disabled={rolling || !!winner}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 sm:px-8 sm:py-3.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-xs sm:text-sm shadow-xl active:scale-95 disabled:opacity-40"
          >
            <Dices size={16} />
            {winner ? 'Có nhà vô địch!' : rolling ? 'Đang tung...' : `Đội ${activeHorse.name} — Tung!`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CaNguaGame;
