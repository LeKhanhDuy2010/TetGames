import React, { useState } from 'react';
import { showGameNotice } from '../../components/GameNoticePopup';
import { soundEffects } from './soundEffects';

interface WheelSlice {
  text: string;
  shortText: string;
  color: string;
  textColor: string;
  icon: string;
}

const DEFAULT_SLICES: WheelSlice[] = [
  { text: 'Lì xì 50.000đ', shortText: 'Lì xì 50k', color: '#dc2626', textColor: '#ffffff', icon: '🧧' },
  { text: 'Hôn má 3 cái', shortText: 'Hôn 3 cái', color: '#ec4899', textColor: '#ffffff', icon: '💋' },
  { text: 'Mát xa 10 phút', shortText: 'Mát xa 10p', color: '#f59e0b', textColor: '#78350f', icon: '💆' },
  { text: 'Bao chầu trà sữa', shortText: 'Trà sữa', color: '#3b82f6', textColor: '#ffffff', icon: '🧋' },
  { text: 'Rửa chén 1 ngày', shortText: 'Rửa chén', color: '#84cc16', textColor: '#1e3a1e', icon: '🍽️' },
  { text: '1 Điều ước bí mật', shortText: 'Điều ước', color: '#8b5cf6', textColor: '#ffffff', icon: '🎁' },
  { text: 'Chụp 5 ảnh đôi cute', shortText: '5 ảnh đôi', color: '#f43f5e', textColor: '#ffffff', icon: '📸' },
  { text: 'Thêm 1 lượt quay', shortText: 'Thêm lượt', color: '#eab308', textColor: '#713f12', icon: '🌟' }
];

const VongQuayGame: React.FC = () => {
  const [slices] = useState<WheelSlice[]>(DEFAULT_SLICES);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);

  const spinWheel = () => {
    if (isSpinning) return;

    setIsSpinning(true);

    // Random slice index (0 to slices.length - 1)
    const sliceCount = slices.length;
    const sliceAngle = 360 / sliceCount;
    const targetSliceIndex = Math.floor(Math.random() * sliceCount);

    // Calculate rotation: 5 full rounds (1800 deg) + angle to target slice
    // Pointer is at the top (270 deg or 90 deg depending on orientation)
    // Pointer is at top (270 deg in canvas or top 0 deg):
    const extraRounds = 360 * 6;
    const targetAngle = 360 - (targetSliceIndex * sliceAngle + sliceAngle / 2);
    const totalRotation = rotation + extraRounds + (targetAngle - (rotation % 360));

    setRotation(totalRotation);

    // Sound effect simulation
    const tickInterval = setInterval(() => {
      soundEffects.playWheelTick();
    }, 180);

    setTimeout(() => {
      clearInterval(tickInterval);
      setIsSpinning(false);
      const picked = slices[targetSliceIndex];
      soundEffects.playWin();
      showGameNotice(
        `${picked.icon} ${picked.text}\nHãy mau mau thực hiện phần quà / kèo phạt này ngay nhé! 🧧🎉`,
        'success',
        'KẾT QUẢ VÒNG QUAY'
      );
    }, 4500);
  };

  const sliceAngle = 360 / slices.length;

  return (
    <div className="w-full max-w-xl mx-auto space-y-2.5 sm:space-y-5 text-center">

      {/* Header (compact on mobile so wheel + legend fit 1 frame!) */}
      <div className="bg-gradient-to-r from-red-950 via-stone-900 to-red-950 px-3 py-2 sm:p-4 rounded-2xl sm:rounded-3xl border border-amber-500/40 shadow-xl">
        <h3 className="hidden sm:block font-romantic text-3xl font-bold text-amber-300 drop-shadow">
          Vòng Quay Lì Xì & Thách Đố 🎡
        </h3>
        <p className="text-[11px] sm:text-xs text-amber-200/80">
          Quay tìm phần thưởng hoặc kèo phạt vui nhộn ngày Tết!
        </p>
      </div>

      {/* Wheel Arena */}
      <div className="relative w-72 h-72 sm:w-84 sm:h-84 md:w-96 md:h-96 mx-auto flex items-center justify-center p-2.5 sm:p-4">

        {/* Pointer Arrow at the Top */}
        <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-30 drop-shadow-xl flex flex-col items-center">
          <div className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[28px] border-t-amber-400" />
          <div className="w-3 h-3 rounded-full bg-red-600 border border-amber-300 -mt-1 shadow" />
        </div>

        {/* Outer Ring */}
        <div className="w-full h-full rounded-full p-3 bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-700 shadow-2xl border-4 border-amber-500 flex items-center justify-center">

          {/* Rotating Wheel Disc */}
          <div
            className="w-full h-full rounded-full overflow-hidden relative shadow-inner transition-transform duration-[4500ms] cubic-bezier(0.15, 0.9, 0.25, 1)"
            style={{
              transform: `rotate(${rotation}deg)`
            }}
          >
            {/* Slices drawn with SVG */}
            <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
              {slices.map((slice, i) => {
                const startAngle = (i * sliceAngle * Math.PI) / 180;
                const endAngle = (((i + 1) * sliceAngle) * Math.PI) / 180;
                const x1 = 50 + 50 * Math.cos(startAngle);
                const y1 = 50 + 50 * Math.sin(startAngle);
                const x2 = 50 + 50 * Math.cos(endAngle);
                const y2 = 50 + 50 * Math.sin(endAngle);

                const pathData = `M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`;

                const midAngleDeg = (i + 0.5) * sliceAngle;
                const midAngle = (midAngleDeg * Math.PI) / 180;
                // Place icon near outer rim and short label radially inside the wedge (never overflows!)
                const iconX = 50 + 41 * Math.cos(midAngle);
                const iconY = 50 + 41 * Math.sin(midAngle);
                const textX = 50 + 27.5 * Math.cos(midAngle);
                const textY = 50 + 27.5 * Math.sin(midAngle);
                const flipText = midAngleDeg > 90 && midAngleDeg < 270;
                const textRotation = flipText ? midAngleDeg + 180 : midAngleDeg;

                return (
                  <g key={i}>
                    <path d={pathData} fill={slice.color} stroke="#fbbf24" strokeWidth="0.6" />
                    <text
                      x={iconX}
                      y={iconY}
                      fontSize="5.8"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${midAngleDeg + 90}, ${iconX}, ${iconY})`}
                    >
                      {slice.icon}
                    </text>
                    <text
                      x={textX}
                      y={textY}
                      fill={slice.textColor}
                      fontSize="3.4"
                      fontWeight="800"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${textRotation}, ${textX}, ${textY})`}
                    >
                      {slice.shortText}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Center Spin Button */}
          <button
            onClick={spinWheel}
            disabled={isSpinning}
            className="absolute z-20 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-red-600 via-rose-500 to-amber-500 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_0_20px_rgba(239,68,68,0.7)] border-4 border-amber-300 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform disabled:opacity-80"
          >
            {isSpinning ? 'Quay...' : 'QUAY'}
          </button>

        </div>

      </div>

      {/* Slice Legend List */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 text-left">
        {slices.map((s, i) => (
          <div
            key={i}
            className="px-2 py-1.5 sm:p-2.5 rounded-xl bg-black/40 border border-white/10 flex items-center gap-1.5 text-[11px] sm:text-xs"
          >
            <span className="text-sm sm:text-base shrink-0">{s.icon}</span>
            <span className="text-white/90 font-medium truncate">{s.text}</span>
          </div>
        ))}
      </div>

    </div>
  );
};

export default VongQuayGame;
