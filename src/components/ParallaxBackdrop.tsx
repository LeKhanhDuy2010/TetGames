import React, { useEffect, useState } from 'react';

export const ParallaxBackdrop: React.FC = () => {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setScrollY(window.scrollY || 0);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      {/* Far golden ambient orbs */}
      <div
        className="absolute -top-24 -left-24 w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-amber-500/12 blur-3xl will-change-transform"
        style={{ transform: `translate3d(0, ${(scrollY * 0.08).toFixed(1)}px, 0)` }}
      />
      <div
        className="absolute top-[38%] -right-24 w-80 h-80 sm:w-[440px] sm:h-[440px] rounded-full bg-rose-600/15 blur-3xl will-change-transform"
        style={{ transform: `translate3d(0, ${(-scrollY * 0.1).toFixed(1)}px, 0)` }}
      />
      <div
        className="absolute bottom-[-80px] left-[25%] w-72 h-72 rounded-full bg-yellow-500/10 blur-3xl will-change-transform"
        style={{ transform: `translate3d(0, ${(-scrollY * 0.06).toFixed(1)}px, 0)` }}
      />

      {/* Mid-depth floating lanterns */}
      <div
        className="absolute top-[14%] left-[4%] text-5xl sm:text-7xl opacity-[0.14] blur-[0.5px] will-change-transform"
        style={{ transform: `translate3d(0, ${(scrollY * 0.18).toFixed(1)}px, 0)` }}
      >
        🏮
      </div>
      <div
        className="absolute top-[22%] right-[6%] text-4xl sm:text-6xl opacity-[0.12] blur-[0.5px] will-change-transform"
        style={{ transform: `translate3d(0, ${(scrollY * 0.14).toFixed(1)}px, 0)` }}
      >
        🏮
      </div>

      {/* Foreground depth flowers (scroll faster for 3D depth) */}
      <div
        className="absolute top-[52%] left-[8%] text-4xl sm:text-5xl opacity-[0.10] will-change-transform"
        style={{ transform: `translate3d(0, ${(-scrollY * 0.22).toFixed(1)}px, 0) rotate(-14deg)` }}
      >
        🌸
      </div>
      <div
        className="absolute top-[70%] right-[10%] text-4xl sm:text-6xl opacity-[0.10] will-change-transform"
        style={{ transform: `translate3d(0, ${(-scrollY * 0.26).toFixed(1)}px, 0) rotate(18deg)` }}
      >
        🌼
      </div>
    </div>
  );
};
