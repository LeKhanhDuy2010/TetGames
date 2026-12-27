import React from 'react';
import Dice3D, { DiceData } from './Dice3D';

interface BauCuaArena3DProps {
  dices: DiceData[];
  status: 'idle' | 'betting' | 'shaking' | 'closed' | 'open';
  countdown: number;
  label?: string;
}

const BauCuaArena3D: React.FC<BauCuaArena3DProps> = ({
  dices,
  status,
  countdown,
  label
}) => {
  const isShaking = status === 'shaking';
  const isOpen = status === 'open';

  return (
    <div
      className="relative w-full max-w-sm sm:max-w-md mx-auto my-3 flex flex-col items-center justify-center select-none"
      style={{ perspective: '1200px' }}
    >
      {/* 3D Deep Ground Shadow */}
      <div
        className="absolute bottom-2 w-64 sm:w-72 h-20 rounded-full bg-black/60 blur-xl pointer-events-none transition-all duration-700"
        style={{
          transform: isShaking ? 'scale(1.08)' : 'scale(1)',
          opacity: isOpen ? 0.75 : 0.6
        }}
      />

      {/* 3D Tilted Arena Base (Plate & Dices) */}
      <div
        className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center transition-transform duration-700 ease-out"
        style={{
          transformStyle: 'preserve-3d',
          transform: 'rotateX(26deg)',
        }}
      >
        {/* ===================== THE CERAMIC PLATE (DĨA) ===================== */}
        <div
          className="absolute inset-0 rounded-full shadow-[0_25px_35px_rgba(0,0,0,0.8),inset_0_4px_8px_rgba(255,255,255,0.4)] transition-all"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #fef3c7 0%, #f59e0b 45%, #b45309 85%, #78350f 100%)',
            border: '8px solid #d97706',
            boxShadow: '0 20px 30px rgba(0,0,0,0.7), inset 0 2px 6px rgba(255,255,255,0.8), inset 0 -6px 12px rgba(0,0,0,0.4)',
          }}
        >
          {/* Inner Golden Porcelain Ring */}
          <div
            className="w-full h-full rounded-full flex items-center justify-center relative overflow-hidden"
            style={{
              background: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #fef9c3 35%, #fde047 80%, #ca8a04 100%)',
              border: '4px solid #b45309',
              boxShadow: 'inset 0 10px 25px rgba(0,0,0,0.4), inset 0 0 15px rgba(180,83,9,0.5)',
            }}
          >
            {/* Traditional Decorative Lotus Filigree Ring */}
            <div className="absolute inset-3 rounded-full border-2 border-dashed border-amber-600/40 pointer-events-none" />
            <div className="absolute inset-7 rounded-full border border-amber-500/30 pointer-events-none" />

            {/* Tet Auspicious Center Stamp */}
            <div className="absolute opacity-15 pointer-events-none text-red-700 text-6xl font-black font-serif select-none">
              春
            </div>

            {/* ===================== 3D DICES CONTAINER ===================== */}
            <div
              className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2.5"
              style={{
                transformStyle: 'preserve-3d',
                transform: 'translateZ(18px)',
              }}
            >
              {dices.map((dice, idx) => (
                <div
                  key={idx}
                  className="transition-all duration-700"
                  style={{
                    transform: idx === 1
                      ? 'translateY(-6px) translateZ(8px)'
                      : idx === 0
                      ? 'rotate(-8deg) translateX(-2px)'
                      : 'rotate(8deg) translateX(2px)',
                  }}
                >
                  <Dice3D
                    targetDice={dice}
                    isRolling={isShaking}
                    diceIndex={idx}
                    size={52}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ===================== 3D BOWL LID (BÁT ÚP) ===================== */}
        <div
          className={`absolute inset-0 rounded-full z-30 flex flex-col items-center justify-center transition-all duration-700 ease-out will-change-transform ${
            isShaking ? 'animate-bounce' : ''
          }`}
          style={{
            transformStyle: 'preserve-3d',
            transform: isOpen
              ? 'translateY(-230px) translateZ(120px) rotateX(15deg) scale(0.92)'
              : isShaking
              ? 'translateZ(30px) scale(1.02)'
              : 'translateZ(24px) scale(1)',
            opacity: isOpen ? 0 : 1,
            pointerEvents: isOpen ? 'none' : 'auto',
            background: 'radial-gradient(circle at 35% 30%, #ef4444 0%, #b91c1c 45%, #7f1d1d 85%, #450a0a 100%)',
            border: '6px solid #fbbf24',
            boxShadow: isOpen
              ? 'none'
              : '0 28px 45px rgba(0,0,0,0.85), inset 0 8px 16px rgba(255,255,255,0.35), inset 0 -12px 24px rgba(0,0,0,0.6)',
          }}
        >
          {/* Top Knob of the Lacquer Bowl */}
          <div
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-3 border-amber-300 flex items-center justify-center shadow-2xl relative"
            style={{
              background: 'radial-gradient(circle at 35% 30%, #fbbf24 0%, #d97706 60%, #78350f 100%)',
              boxShadow: '0 6px 14px rgba(0,0,0,0.6), inset 0 2px 4px rgba(255,255,255,0.7)',
            }}
          >
            {countdown > 0 ? (
              <span className="text-3xl sm:text-4xl font-black text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] font-mono animate-pulse">
                {countdown}
              </span>
            ) : (
              <span className="text-2xl sm:text-3xl drop-shadow select-none">🏮</span>
            )}
          </div>

          {/* Golden Pattern Band around the bowl */}
          <div className="absolute inset-x-5 top-1/2 -translate-y-1/2 flex items-center justify-between px-3 pointer-events-none opacity-60">
            <span className="text-amber-300 text-xs font-serif font-black">福</span>
            <span className="text-amber-300 text-xs font-serif font-black">禄</span>
            <span className="text-amber-300 text-xs font-serif font-black">寿</span>
          </div>

          {/* Subtitle / Status Text */}
          <div className="mt-3 bg-black/75 md:backdrop-blur-sm px-3.5 py-1 rounded-full border border-amber-400/40 shadow">
            {countdown > 0 ? (
              <span className="text-[11px] sm:text-xs font-black text-amber-300 tracking-wide uppercase animate-pulse">
                Đang Lắc: {countdown}s (Đặt thêm!)
              </span>
            ) : (
              <span className="text-[10px] sm:text-[11px] font-bold text-amber-200 tracking-wide">
                {label || (status === 'closed' ? 'Chưa Mở Bát (Vẫn cược được!)' : 'Bầu Cua May Mắn')}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BauCuaArena3D;
