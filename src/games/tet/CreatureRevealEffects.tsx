import React, { useEffect, useState } from 'react';
import { BauCuaDice } from './multiplayerTypes';
import { soundEffects } from './soundEffects';

interface CreatureRevealEffectsProps {
  dices: BauCuaDice[];
  active: boolean;
  onFinished?: () => void;
}

const CreatureRevealEffects: React.FC<CreatureRevealEffectsProps> = ({
  dices,
  active,
  onFinished
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!active || dices.length === 0) {
      setVisible(false);
      return;
    }

    setVisible(true);

    // Trigger specific sound effects for unique creatures present
    const distinctIds = Array.from(new Set(dices.map(d => d.id)));

    if (distinctIds.includes('ga')) {
      setTimeout(() => soundEffects.playRoosterCrow(), 150);
    }
    if (distinctIds.includes('bau')) {
      setTimeout(() => soundEffects.playWhoosh(), 200);
    }
    if (distinctIds.includes('cua')) {
      setTimeout(() => soundEffects.playCrabSnap(), 300);
    }
    if (distinctIds.includes('tom')) {
      setTimeout(() => soundEffects.playBoing(), 350);
    }
    if (distinctIds.includes('ca')) {
      setTimeout(() => soundEffects.playSplash(), 400);
    }
    if (distinctIds.includes('nai')) {
      setTimeout(() => soundEffects.playDeerChime(), 450);
    }

    const timer = setTimeout(() => {
      setVisible(false);
      if (onFinished) onFinished();
    }, 2800);

    return () => clearTimeout(timer);
  }, [active, dices]);

  if (!visible || dices.length === 0) return null;

  // Counts of each creature
  const counts: Record<string, number> = {};
  dices.forEach(d => {
    counts[d.id] = (counts[d.id] || 0) + 1;
  });

  return (
    <div
      onClick={() => setVisible(false)}
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden flex items-center justify-center select-none"
    >
      <style>{`
        /* 🦀 CUA: Bò chéo từ góc trên xuống */
        @keyframes crabCrawlDown {
          0% {
            transform: translate(120vw, -30vh) rotate(-15deg) scale(0.6);
            opacity: 0;
          }
          20% {
            opacity: 1;
          }
          50% {
            transform: translate(25vw, 15vh) rotate(10deg) scale(1.1);
          }
          75% {
            transform: translate(10vw, 25vh) rotate(-8deg) scale(1);
          }
          100% {
            transform: translate(-120vw, 60vh) rotate(-20deg) scale(0.8);
            opacity: 0;
          }
        }

        /* 🐓 GÀ: Nhảy vọt từ dưới lên vỗ cánh gáy */
        @keyframes roosterJumpUp {
          0% {
            transform: translate(0, 100vh) scale(0.5);
            opacity: 0;
          }
          25% {
            transform: translate(0, -10vh) scale(1.25);
            opacity: 1;
          }
          35% {
            transform: translate(0, 0vh) scale(1.1);
          }
          65% {
            transform: translate(0, -5vh) rotate(-6deg) scale(1.15);
          }
          85% {
            transform: translate(0, 5vh) rotate(6deg) scale(1);
            opacity: 1;
          }
          100% {
            transform: translate(0, 100vh) scale(0.6);
            opacity: 0;
          }
        }

        /* 🍐 BẦU: Bay vèo xoay tít phóng ra tung vàng */
        @keyframes gourdFlySpin {
          0% {
            transform: scale(0.1) rotate(0deg);
            opacity: 0;
          }
          25% {
            transform: scale(1.3) rotate(360deg);
            opacity: 1;
          }
          50% {
            transform: scale(1.1) rotate(720deg) translateY(-20px);
          }
          75% {
            transform: scale(1.2) rotate(1080deg) translateY(-40px);
            opacity: 1;
          }
          100% {
            transform: scale(0.2) rotate(1440deg) translateY(-100vh);
            opacity: 0;
          }
        }

        /* 🦐 TÔM: Búng tanh tách nhảy tưng tưng */
        @keyframes shrimpBoingUp {
          0% {
            transform: translate(-80vw, 80vh) rotate(-45deg) scale(0.5);
            opacity: 0;
          }
          30% {
            transform: translate(-20vw, -15vh) rotate(30deg) scale(1.2);
            opacity: 1;
          }
          55% {
            transform: translate(15vw, 20vh) rotate(-20deg) scale(1);
          }
          80% {
            transform: translate(40vw, -10vh) rotate(25deg) scale(1.1);
            opacity: 1;
          }
          100% {
            transform: translate(100vw, 80vh) rotate(45deg) scale(0.6);
            opacity: 0;
          }
        }

        /* 🐟 CÁ: Bơi lượn uốn khúc qua màn hình */
        @keyframes fishSwimAcross {
          0% {
            transform: translate(-100vw, 15vh) scaleX(1) scale(0.7);
            opacity: 0;
          }
          20% {
            opacity: 1;
          }
          40% {
            transform: translate(-20vw, -10vh) rotate(-15deg) scaleX(1) scale(1.15);
          }
          70% {
            transform: translate(30vw, 10vh) rotate(15deg) scaleX(1) scale(1.1);
          }
          100% {
            transform: translate(120vw, -15vh) scaleX(1) scale(0.8);
            opacity: 0;
          }
        }

        /* 🦌 NAI: Nhảy nhót nhẹ nhàng kèm sao bay */
        @keyframes deerPranceAcross {
          0% {
            transform: translate(110vw, 10vh) scale(0.6);
            opacity: 0;
          }
          25% {
            transform: translate(30vw, -10vh) scale(1.15);
            opacity: 1;
          }
          50% {
            transform: translate(-10vw, 5vh) scale(1);
          }
          75% {
            transform: translate(-40vw, -8vh) scale(1.1);
            opacity: 1;
          }
          100% {
            transform: translate(-120vw, 10vh) scale(0.6);
            opacity: 0;
          }
        }

        .animate-crab-crawl {
          animation: crabCrawlDown 2.6s cubic-bezier(0.2, 0.8, 0.3, 1) forwards;
        }
        .animate-rooster-jump {
          animation: roosterJumpUp 2.6s cubic-bezier(0.25, 1, 0.5, 1) forwards;
        }
        .animate-gourd-fly {
          animation: gourdFlySpin 2.6s cubic-bezier(0.2, 0.9, 0.3, 1) forwards;
        }
        .animate-shrimp-boing {
          animation: shrimpBoingUp 2.6s cubic-bezier(0.3, 1.2, 0.4, 1) forwards;
        }
        .animate-fish-swim {
          animation: fishSwimAcross 2.6s ease-in-out forwards;
        }
        .animate-deer-prance {
          animation: deerPranceAcross 2.6s ease-in-out forwards;
        }
      `}</style>

      {/* 🦀 CUA: Bò từ góc trên xuống */}
      {counts['cua'] && (
        <div className="absolute animate-crab-crawl flex flex-col items-center drop-shadow-[0_15px_30px_rgba(244,63,94,0.6)]">
          <div className="bg-red-600/90 text-white font-black text-xs sm:text-sm px-3 py-1 rounded-2xl shadow-xl border border-amber-300 mb-1 whitespace-nowrap animate-bounce">
            🦀 Cua bò lộc tới! {counts['cua'] > 1 ? `x${counts['cua']} CUA` : 'Càng kẹp tiền!'}
          </div>
          <span className="text-8xl sm:text-9xl transform active:scale-110">🦀</span>
        </div>
      )}

      {/* 🐓 GÀ: Bật lên vỗ cánh gáy */}
      {counts['ga'] && (
        <div className="absolute animate-rooster-jump flex flex-col items-center drop-shadow-[0_15px_30px_rgba(239,68,68,0.7)]">
          <div className="bg-gradient-to-r from-red-600 to-amber-500 text-white font-black text-sm sm:text-base px-4 py-1.5 rounded-full shadow-2xl border-2 border-yellow-300 mb-2 whitespace-nowrap animate-pulse">
            📢 Ò Ó O O O! {counts['ga'] > 1 ? `x${counts['ga']} GÀ ĐẠI CÁT!` : 'ĐẠI CÁT ĐẠI LỢI! 🐓'}
          </div>
          <span className="text-9xl sm:text-[10rem]">🐓</span>
        </div>
      )}

      {/* 🍐 BẦU: Bay vèo xoay tít */}
      {counts['bau'] && (
        <div className="absolute animate-gourd-fly flex flex-col items-center drop-shadow-[0_20px_40px_rgba(34,197,94,0.7)]">
          <div className="bg-gradient-to-r from-green-600 to-emerald-500 text-white font-black text-xs sm:text-sm px-3.5 py-1.5 rounded-2xl shadow-2xl border-2 border-yellow-300 mb-2 whitespace-nowrap">
            ✨ Bầu Hồ Lô Tài Lộc! {counts['bau'] > 1 ? `x${counts['bau']} BẦU` : 'Vàng bạc đầy nhà! 💰'}
          </div>
          <span className="text-9xl sm:text-[10rem]">🍐</span>
        </div>
      )}

      {/* 🦐 TÔM: Búng tanh tách */}
      {counts['tom'] && (
        <div className="absolute animate-shrimp-boing flex flex-col items-center drop-shadow-[0_15px_30px_rgba(249,115,22,0.6)]">
          <div className="bg-orange-600/90 text-white font-black text-xs sm:text-sm px-3.5 py-1 rounded-2xl shadow-xl border border-yellow-300 mb-1 whitespace-nowrap animate-bounce">
            🦐 Tôm nhảy tanh tách! {counts['tom'] > 1 ? `x${counts['tom']} TÔM` : 'Sung túc quanh năm!'}
          </div>
          <span className="text-8xl sm:text-9xl">🦐</span>
        </div>
      )}

      {/* 🐟 CÁ: Bơi lội đớp bọt nước */}
      {counts['ca'] && (
        <div className="absolute animate-fish-swim flex flex-col items-center drop-shadow-[0_15px_30px_rgba(59,130,246,0.6)]">
          <div className="bg-blue-600/90 text-white font-black text-xs sm:text-sm px-3.5 py-1 rounded-2xl shadow-xl border border-blue-300 mb-1 whitespace-nowrap animate-pulse">
            🐟 Cá chép hóa rồng! {counts['ca'] > 1 ? `x${counts['ca']} CÁ` : 'Bơi trong biển lộc!'}
          </div>
          <span className="text-8xl sm:text-9xl">🐟</span>
        </div>
      )}

      {/* 🦌 NAI: Nhảy nhót nhẹ nhàng */}
      {counts['nai'] && (
        <div className="absolute animate-deer-prance flex flex-col items-center drop-shadow-[0_15px_30px_rgba(245,158,11,0.6)]">
          <div className="bg-amber-600/90 text-white font-black text-xs sm:text-sm px-3.5 py-1 rounded-2xl shadow-xl border border-yellow-300 mb-1 whitespace-nowrap">
            🦌 Hươu Nai may mắn! {counts['nai'] > 1 ? `x${counts['nai']} NAI` : 'Bình an đại cát!'}
          </div>
          <span className="text-8xl sm:text-9xl">🦌</span>
        </div>
      )}

    </div>
  );
};

export default CreatureRevealEffects;
