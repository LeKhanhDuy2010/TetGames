import React, { useEffect, useState, useMemo } from 'react';

export interface DiceData {
  id: string;
  name: string;
  icon: string;
  color?: string;
}

interface Dice3DProps {
  targetDice: DiceData;
  isRolling: boolean;
  size?: number; // Size in px
  diceIndex?: number; // 0, 1, 2 to differentiate physics
}

// 6 Mặt Xúc Xắc Bầu Cua 3D
// Front: Bầu (0, 0)
// Back: Cua (0, 180)
// Right: Tôm (0, -90)
// Left: Cá (0, 90)
// Top: Gà (-90, 0)
// Bottom: Nai (90, 0)
const DICE_FACES = [
  { id: 'bau', name: 'Bầu', icon: '🍐', color: 'text-emerald-700', border: 'border-emerald-300', rotX: 0, rotY: 0 },
  { id: 'cua', name: 'Cua', icon: '🦀', color: 'text-rose-700', border: 'border-rose-300', rotX: 0, rotY: 180 },
  { id: 'tom', name: 'Tôm', icon: '🦐', color: 'text-amber-700', border: 'border-amber-300', rotX: 0, rotY: -90 },
  { id: 'ca', name: 'Cá', icon: '🐟', color: 'text-sky-700', border: 'border-sky-300', rotX: 0, rotY: 90 },
  { id: 'ga', name: 'Gà', icon: '🐓', color: 'text-red-700', border: 'border-red-300', rotX: -90, rotY: 0 },
  { id: 'nai', name: 'Nai', icon: '🦌', color: 'text-yellow-800', border: 'border-yellow-400', rotX: 90, rotY: 0 },
];

const Dice3D: React.FC<Dice3DProps> = ({
  targetDice,
  isRolling,
  size = 54,
  diceIndex = 0
}) => {
  const halfSize = size / 2;

  // Find target face orientation
  const targetFace = useMemo(() => {
    return DICE_FACES.find(f => f.id === targetDice?.id) || DICE_FACES[0];
  }, [targetDice?.id]);

  // Subtle organic tilt so dice don't rest unnaturally flat
  const restTilt = useMemo(() => {
    const tilts = [
      { x: -6, y: 8, z: -4 },
      { x: 5, y: -7, z: 6 },
      { x: -4, y: 5, z: -8 }
    ];
    return tilts[diceIndex % tilts.length];
  }, [diceIndex]);

  const [rotation, setRotation] = useState({
    x: targetFace.rotX + restTilt.x,
    y: targetFace.rotY + restTilt.y,
    z: restTilt.z
  });

  const [tumbleCount, setTumbleCount] = useState(0);

  useEffect(() => {
    let interval: any;
    if (isRolling) {
      // Rapid rolling tumble every 120ms for vibrant continuous 3D spin
      interval = setInterval(() => {
        setRotation(prev => ({
          x: prev.x + (Math.floor(Math.random() * 3) + 2) * 180 + (diceIndex * 45),
          y: prev.y + (Math.floor(Math.random() * 3) + 2) * 180 + (diceIndex * 60),
          z: prev.z + (Math.random() > 0.5 ? 90 : -90)
        }));
        setTumbleCount(c => c + 1);
      }, 140);
    } else {
      // Settle down to target face with multiple 360 full spins
      const extraSpins = 360 * 4;
      setRotation({
        x: targetFace.rotX + extraSpins + restTilt.x,
        y: targetFace.rotY + extraSpins + restTilt.y,
        z: restTilt.z
      });
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRolling, targetFace, restTilt, diceIndex]);

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{
        width: size,
        height: size,
        perspective: size * 10,
        margin: '0 4px',
      }}
    >
      {/* 3D Dynamic Ambient Shadow */}
      <div
        className="absolute -bottom-3 rounded-full bg-black/60 blur-[6px] pointer-events-none transition-all duration-500"
        style={{
          width: size * 1.05,
          height: size * 0.45,
          transform: isRolling
            ? `scale(${0.6 + Math.sin(tumbleCount) * 0.2}) translateY(-16px)`
            : 'scale(1) translateY(0)',
          opacity: isRolling ? 0.35 : 0.7,
        }}
      />

      {/* 3D Cube with hardware acceleration */}
      <div
        className="relative w-full h-full transition-transform will-change-transform"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg) rotateZ(${rotation.z}deg) translateZ(${isRolling ? 15 : 0}px)`,
          transitionDuration: isRolling ? '140ms' : '1100ms',
          transitionTimingFunction: isRolling ? 'linear' : 'cubic-bezier(0.2, 0.85, 0.3, 1.15)',
        }}
      >
        {/* FACE 1: FRONT - BẦU */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-amber-50 via-white to-amber-100 rounded-2xl border-2 border-amber-300 shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-2px_5px_rgba(0,0,0,0.18)] flex flex-col items-center justify-center backface-hidden"
          style={{ transform: `translateZ(${halfSize}px)` }}
        >
          <span className="text-2xl sm:text-3xl filter drop-shadow">🍐</span>
          <span className="text-[8px] font-black text-emerald-800 tracking-tighter uppercase mt-0.5">Bầu</span>
        </div>

        {/* FACE 2: BACK - CUA */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-amber-50 via-white to-amber-100 rounded-2xl border-2 border-amber-300 shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-2px_5px_rgba(0,0,0,0.18)] flex flex-col items-center justify-center backface-hidden"
          style={{ transform: `rotateY(180deg) translateZ(${halfSize}px)` }}
        >
          <span className="text-2xl sm:text-3xl filter drop-shadow">🦀</span>
          <span className="text-[8px] font-black text-rose-800 tracking-tighter uppercase mt-0.5">Cua</span>
        </div>

        {/* FACE 3: RIGHT - TÔM */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-amber-50 via-white to-amber-100 rounded-2xl border-2 border-amber-300 shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-2px_5px_rgba(0,0,0,0.18)] flex flex-col items-center justify-center backface-hidden"
          style={{ transform: `rotateY(90deg) translateZ(${halfSize}px)` }}
        >
          <span className="text-2xl sm:text-3xl filter drop-shadow">🦐</span>
          <span className="text-[8px] font-black text-amber-800 tracking-tighter uppercase mt-0.5">Tôm</span>
        </div>

        {/* FACE 4: LEFT - CÁ */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-amber-50 via-white to-amber-100 rounded-2xl border-2 border-amber-300 shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-2px_5px_rgba(0,0,0,0.18)] flex flex-col items-center justify-center backface-hidden"
          style={{ transform: `rotateY(-90deg) translateZ(${halfSize}px)` }}
        >
          <span className="text-2xl sm:text-3xl filter drop-shadow">🐟</span>
          <span className="text-[8px] font-black text-sky-800 tracking-tighter uppercase mt-0.5">Cá</span>
        </div>

        {/* FACE 5: TOP - GÀ */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-amber-50 via-white to-amber-100 rounded-2xl border-2 border-amber-300 shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-2px_5px_rgba(0,0,0,0.18)] flex flex-col items-center justify-center backface-hidden"
          style={{ transform: `rotateX(90deg) translateZ(${halfSize}px)` }}
        >
          <span className="text-2xl sm:text-3xl filter drop-shadow">🐓</span>
          <span className="text-[8px] font-black text-red-800 tracking-tighter uppercase mt-0.5">Gà</span>
        </div>

        {/* FACE 6: BOTTOM - NAI */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-amber-50 via-white to-amber-100 rounded-2xl border-2 border-amber-300 shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-2px_5px_rgba(0,0,0,0.18)] flex flex-col items-center justify-center backface-hidden"
          style={{ transform: `rotateX(-90deg) translateZ(${halfSize}px)` }}
        >
          <span className="text-2xl sm:text-3xl filter drop-shadow">🦌</span>
          <span className="text-[8px] font-black text-yellow-900 tracking-tighter uppercase mt-0.5">Nai</span>
        </div>
      </div>
    </div>
  );
};

export default Dice3D;
