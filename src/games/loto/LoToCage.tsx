import React from 'react';

interface LoToCageProps {
  lastNumber: number | null;
  isSpinning: boolean;
  calledCount: number;
  maxNumber: number;
  callText: string;
  compact?: boolean;
}

const CAGE_BALLS = [
  { n: '03', fill: 'url(#ballRed)', cx: 118, cy: 148, r: 12, anim: 'tumble1' },
  { n: '15', fill: 'url(#ballBlue)', cx: 142, cy: 152, r: 12, anim: 'tumble2' },
  { n: '27', fill: 'url(#ballGold)', cx: 166, cy: 149, r: 12.5, anim: 'tumble3' },
  { n: '38', fill: 'url(#ballGreen)', cx: 186, cy: 140, r: 11.5, anim: 'tumble4' },
  { n: '44', fill: 'url(#ballPurple)', cx: 103, cy: 135, r: 11.5, anim: 'tumble5' },
  { n: '52', fill: 'url(#ballOrange)', cx: 130, cy: 131, r: 12, anim: 'tumble6' },
  { n: '19', fill: 'url(#ballRed)', cx: 154, cy: 128, r: 11.5, anim: 'tumble2' },
  { n: '09', fill: 'url(#ballGreen)', cx: 176, cy: 122, r: 11, anim: 'tumble1' },
  { n: '60', fill: 'url(#ballBlue)', cx: 115, cy: 116, r: 11, anim: 'tumble4' },
  { n: '33', fill: 'url(#ballGold)', cx: 140, cy: 111, r: 11, anim: 'tumble5' },
  { n: '49', fill: 'url(#ballPurple)', cx: 162, cy: 108, r: 10.5, anim: 'tumble3' },
];

export const LoToCage: React.FC<LoToCageProps> = ({
  lastNumber,
  isSpinning,
  calledCount,
  maxNumber,
  callText,
  compact = false,
}) => {
  return (
    <div className={`flex ${compact ? 'flex-row items-center justify-between gap-2.5 sm:flex-col sm:items-center sm:justify-center sm:gap-0' : 'flex-col items-center'} select-none`}>
      <style>{`
        @keyframes lotoCageSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes lotoTumble1 {
          0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
          25% { transform: translate(26px, -42px) rotate(120deg); }
          50% { transform: translate(-18px, -68px) rotate(240deg); }
          75% { transform: translate(-30px, -18px) rotate(310deg); }
        }
        @keyframes lotoTumble2 {
          0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
          25% { transform: translate(-28px, -55px) rotate(-110deg); }
          50% { transform: translate(16px, -74px) rotate(-230deg); }
          75% { transform: translate(32px, -22px) rotate(-320deg); }
        }
        @keyframes lotoTumble3 {
          0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
          25% { transform: translate(-34px, -28px) rotate(140deg); }
          50% { transform: translate(-22px, -66px) rotate(260deg); }
          75% { transform: translate(14px, -36px) rotate(330deg); }
        }
        @keyframes lotoTumble4 {
          0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
          25% { transform: translate(-22px, -60px) rotate(-130deg); }
          50% { transform: translate(-42px, -24px) rotate(-220deg); }
          75% { transform: translate(-8px, -44px) rotate(-310deg); }
        }
        @keyframes lotoTumble5 {
          0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
          25% { transform: translate(38px, -24px) rotate(115deg); }
          50% { transform: translate(26px, -62px) rotate(225deg); }
          75% { transform: translate(8px, -20px) rotate(300deg); }
        }
        @keyframes lotoTumble6 {
          0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
          25% { transform: translate(18px, -56px) rotate(-95deg); }
          50% { transform: translate(-24px, -44px) rotate(-210deg); }
          75% { transform: translate(22px, -12px) rotate(-315deg); }
        }
        .cage-spin-active {
          transform-origin: 145px 108px;
          animation: lotoCageSpin 0.72s linear infinite;
        }
        .crank-spin-active {
          transform-origin: 232px 108px;
          animation: lotoCageSpin 0.72s linear infinite;
        }
        .ball-tumble1 { animation: lotoTumble1 0.55s ease-in-out infinite; }
        .ball-tumble2 { animation: lotoTumble2 0.48s ease-in-out infinite; }
        .ball-tumble3 { animation: lotoTumble3 0.62s ease-in-out infinite; }
        .ball-tumble4 { animation: lotoTumble4 0.51s ease-in-out infinite; }
        .ball-tumble5 { animation: lotoTumble5 0.58s ease-in-out infinite; }
        .ball-tumble6 { animation: lotoTumble6 0.46s ease-in-out infinite; }
        @keyframes lotoBallPop {
          0% { transform: scale(0.45) translateY(-18px); opacity: 0.4; }
          65% { transform: scale(1.1) translateY(2px); opacity: 1; }
          100% { transform: scale(1) translateY(0px); opacity: 1; }
        }
        .ball-pop { animation: lotoBallPop 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
      `}</style>

      {/* Realistic Metallic Brass Lô Tô Cage SVG */}
      <div className={`relative shrink-0 ${compact ? 'w-[100px] sm:w-[270px]' : 'w-[190px] sm:w-[270px]'}`}>
        <svg viewBox="0 0 290 250" className="w-full h-auto drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]">
          <defs>
            {/* Brass & Gold Metallic Gradients */}
            <linearGradient id="brassMain" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff4bd" />
              <stop offset="28%" stopColor="#eab308" />
              <stop offset="58%" stopColor="#b45309" />
              <stop offset="85%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <linearGradient id="brassVertical" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#713f12" />
              <stop offset="25%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#d97706" />
              <stop offset="78%" stopColor="#fde68a" />
              <stop offset="100%" stopColor="#451a03" />
            </linearGradient>
            <linearGradient id="woodBase" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#991b1b" />
              <stop offset="45%" stopColor="#5b0f14" />
              <stop offset="100%" stopColor="#2c0508" />
            </linearGradient>
            <linearGradient id="woodHandle" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#dc2626" />
              <stop offset="50%" stopColor="#7f1d1d" />
              <stop offset="100%" stopColor="#450a0a" />
            </linearGradient>
            <radialGradient id="cageGlass" cx="38%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#fff7d6" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#3b070e" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#120103" stopOpacity="0.72" />
            </radialGradient>

            {/* Glossy 3D Ball Gradients */}
            <radialGradient id="ballRed" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fecaca" />
              <stop offset="30%" stopColor="#ef4444" />
              <stop offset="85%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#450a0a" />
            </radialGradient>
            <radialGradient id="ballBlue" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="30%" stopColor="#0ea5e9" />
              <stop offset="85%" stopColor="#075985" />
              <stop offset="100%" stopColor="#082f49" />
            </radialGradient>
            <radialGradient id="ballGold" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="32%" stopColor="#facc15" />
              <stop offset="85%" stopColor="#ca8a04" />
              <stop offset="100%" stopColor="#713f12" />
            </radialGradient>
            <radialGradient id="ballGreen" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#bbf7d0" />
              <stop offset="30%" stopColor="#22c55e" />
              <stop offset="85%" stopColor="#15803d" />
              <stop offset="100%" stopColor="#052e16" />
            </radialGradient>
            <radialGradient id="ballPurple" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#f5d0fe" />
              <stop offset="30%" stopColor="#d946ef" />
              <stop offset="85%" stopColor="#86198f" />
              <stop offset="100%" stopColor="#4a044e" />
            </radialGradient>
            <radialGradient id="ballOrange" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffedd5" />
              <stop offset="30%" stopColor="#f97316" />
              <stop offset="85%" stopColor="#c2410c" />
              <stop offset="100%" stopColor="#431407" />
            </radialGradient>
            <clipPath id="drumClip">
              <circle cx="145" cy="108" r="71" />
            </clipPath>
          </defs>

          {/* Soft floor shadow */}
          <ellipse cx="145" cy="236" rx="92" ry="9" fill="#000000" opacity="0.55" />

          {/* Ornate Mahogany & Brass Pedestal Base */}
          <path d="M56 220 Q145 205 234 220 L226 234 Q145 224 64 234 Z" fill="url(#woodBase)" stroke="url(#brassMain)" strokeWidth="2.5" />
          <path d="M68 219 Q145 208 222 219" fill="none" stroke="#fde68a" strokeWidth="1.2" opacity="0.65" />

          {/* A-Frame Brass Yoke Stand (Left & Right Arms) */}
          <path d="M74 218 L60 112 Q59 102 69 102 L78 102" fill="none" stroke="url(#brassVertical)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M216 218 L230 112 Q231 102 221 102 L212 102" fill="none" stroke="url(#brassVertical)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          {/* Support cross-arch */}
          <path d="M76 196 Q145 212 214 196" fill="none" stroke="url(#brassMain)" strokeWidth="6" strokeLinecap="round" />

          {/* Axle rod behind drum */}
          <rect x="64" y="103" width="170" height="10" rx="4" fill="url(#brassVertical)" />

          {/* Back Wire Cage Mesh (rotates with drum) */}
          <g className={isSpinning ? 'cage-spin-active' : ''}>
            <circle cx="145" cy="108" r="72" fill="url(#cageGlass)" />
            <ellipse cx="145" cy="108" rx="72" ry="26" fill="none" stroke="#78350f" strokeWidth="2" opacity="0.55" />
            <ellipse cx="145" cy="108" rx="72" ry="52" fill="none" stroke="#92400e" strokeWidth="1.8" opacity="0.45" />
            <ellipse cx="145" cy="108" rx="26" ry="72" fill="none" stroke="#78350f" strokeWidth="2" opacity="0.55" />
            <ellipse cx="145" cy="108" rx="52" ry="72" fill="none" stroke="#92400e" strokeWidth="1.8" opacity="0.45" />
          </g>

          {/* Glossy Numbered Balls Tumbling INSIDE the Cage */}
          <g clipPath="url(#drumClip)">
            {CAGE_BALLS.map((b, i) => (
              <g
                key={i}
                className={isSpinning ? `ball-${b.anim}` : ''}
                style={{ transformOrigin: `${b.cx}px ${b.cy}px` }}
              >
                <circle cx={b.cx} cy={b.cy} r={b.r} fill={b.fill} />
                {/* Specular highlight */}
                <ellipse cx={b.cx - b.r * 0.32} cy={b.cy - b.r * 0.34} rx={b.r * 0.32} ry={b.r * 0.2} fill="#ffffff" opacity="0.72" />
                {/* Printed number circle */}
                <circle cx={b.cx} cy={b.cy + 0.5} r={b.r * 0.48} fill="#fffaf0" opacity="0.92" />
                <text
                  x={b.cx}
                  y={b.cy + 3.2}
                  textAnchor="middle"
                  fontSize={b.r * 0.62}
                  fontWeight="900"
                  fill="#29080c"
                >
                  {b.n}
                </text>
              </g>
            ))}
          </g>

          {/* Front Brass Wire Cage Layer (creates real depth!) */}
          <g className={isSpinning ? 'cage-spin-active' : ''}>
            {/* Outer heavy brass rim */}
            <circle cx="145" cy="108" r="73" fill="none" stroke="url(#brassMain)" strokeWidth="6" />
            <circle cx="145" cy="108" r="69" fill="none" stroke="#451a03" strokeWidth="1" opacity="0.6" />

            {/* Curved metallic wire ribs */}
            <ellipse cx="145" cy="108" rx="71" ry="26" fill="none" stroke="url(#brassMain)" strokeWidth="2.4" opacity="0.9" />
            <ellipse cx="145" cy="108" rx="71" ry="52" fill="none" stroke="url(#brassMain)" strokeWidth="2" opacity="0.82" />
            <ellipse cx="145" cy="108" rx="28" ry="71" fill="none" stroke="url(#brassMain)" strokeWidth="2.2" opacity="0.85" />
            <ellipse cx="145" cy="108" rx="54" ry="71" fill="none" stroke="url(#brassMain)" strokeWidth="1.9" opacity="0.78" />
            <line x1="72" y1="108" x2="218" y2="108" stroke="url(#brassMain)" strokeWidth="2.6" />
            <line x1="145" y1="35" x2="145" y2="181" stroke="url(#brassMain)" strokeWidth="2.6" />

            {/* Corner brass rivets around rim */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const rx = 145 + Math.cos(rad) * 73;
              const ry = 108 + Math.sin(rad) * 73;
              return <circle key={deg} cx={rx} cy={ry} r="2.8" fill="#fef08a" stroke="#78350f" strokeWidth="0.9" />;
            })}

            {/* Shiny glass arc reflection */}
            <path d="M96 64 Q122 44 156 48" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.32" />
          </g>

          {/* Left & Right Axle Bearing Hubs */}
          <circle cx="66" cy="108" r="8.5" fill="url(#brassMain)" stroke="#451a03" strokeWidth="1.8" />
          <circle cx="66" cy="108" r="3.2" fill="#fff7d6" />
          <circle cx="224" cy="108" r="8.5" fill="url(#brassMain)" stroke="#451a03" strokeWidth="1.8" />
          <circle cx="224" cy="108" r="3.2" fill="#fff7d6" />

          {/* Animated Hand Crank (Right side) */}
          <g className={isSpinning ? 'crank-spin-active' : ''}>
            <line x1="232" y1="108" x2="262" y2="132" stroke="url(#brassMain)" strokeWidth="6" strokeLinecap="round" />
            <rect x="256" y="124" width="22" height="12" rx="6" fill="url(#woodHandle)" stroke="#fde047" strokeWidth="1.4" />
          </g>

          {/* Brass Ball Drop Chute */}
          <path d="M126 179 L164 179 L174 205 L116 205 Z" fill="url(#brassVertical)" stroke="#451a03" strokeWidth="1.6" />
          <rect x="112" y="201" width="66" height="8" rx="4" fill="url(#brassMain)" stroke="#451a03" strokeWidth="1.2" />
        </svg>

        {/* Emerging Winning Ball Spotlight Tray (only shown once spinning or a number is drawn — no idle dice!) */}
        {(isSpinning || lastNumber !== null) && (
          <div className={`${compact ? 'hidden sm:flex' : 'flex'} flex-col items-center -mt-3 relative z-20`}>
            <div
              key={isSpinning ? 'spin' : String(lastNumber)}
              className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full border-[3.5px] border-amber-100 shadow-[0_0_28px_rgba(251,191,36,0.75),inset_0_-8px_14px_rgba(146,64,14,0.6)] flex items-center justify-center ${
                isSpinning
                  ? 'bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 animate-pulse scale-95 opacity-80'
                  : 'bg-gradient-to-br from-yellow-100 via-amber-400 to-orange-600 ball-pop'
              }`}
            >
              {/* Glossy top reflection */}
              <div className="absolute top-1.5 left-3 w-6 h-2.5 rounded-full bg-white/70 -rotate-12 blur-[0.5px] pointer-events-none" />
              {/* Inner white medallion like real lotto ball */}
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/95 shadow-inner flex items-center justify-center border border-amber-200/80">
                <span className="text-xl sm:text-3xl font-black text-red-950 leading-none">
                  {isSpinning ? '?' : lastNumber}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact Mobile Ball + Caption Side Panel */}
      {compact ? (
        <div className="flex-1 min-w-0 flex sm:flex-col items-center gap-2.5 sm:gap-0 text-left sm:text-center">
          {(isSpinning || lastNumber !== null) && (
            <div
              key={`m_${isSpinning ? 'spin' : String(lastNumber)}`}
              className={`sm:hidden shrink-0 relative w-14 h-14 rounded-full border-[3px] border-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.65)] flex items-center justify-center ${
                isSpinning
                  ? 'bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 animate-pulse scale-95 opacity-80'
                  : 'bg-gradient-to-br from-yellow-100 via-amber-400 to-orange-600 ball-pop'
              }`}
            >
              <div className="w-9 h-9 rounded-full bg-white/95 shadow-inner flex items-center justify-center border border-amber-200/80">
                <span className="text-lg font-black text-red-950 leading-none">
                  {isSpinning ? '?' : lastNumber}
                </span>
              </div>
            </div>
          )}

          <div className="flex-1 min-w-0">
            <p className="sm:mt-3 text-xs sm:text-base font-bold text-amber-200 leading-snug line-clamp-2">
              {isSpinning ? '🎡 Đang quay lồng cầu...' : callText}
            </p>
            <p className="text-[11px] text-white/60 mt-0.5">
              Đã kêu: <strong className="text-amber-300">{calledCount}</strong> / {maxNumber} số
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Call Caption */}
          <p className="mt-2 text-sm sm:text-base font-bold text-amber-200 min-h-[22px] text-center">
            {isSpinning ? '🎡 Đang quay lồng cầu...' : callText}
          </p>
          <p className="text-[11px] text-white/55">
            Đã kêu: <strong>{calledCount}</strong> / {maxNumber} số
          </p>
        </>
      )}
    </div>
  );
};
