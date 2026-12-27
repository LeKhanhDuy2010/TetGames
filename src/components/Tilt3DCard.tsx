import React, { useRef, useState } from 'react';

interface Tilt3DCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  onClick?: () => void;
}

export const Tilt3DCard: React.FC<Tilt3DCardProps> = ({
  children,
  className = '',
  maxTilt = 9,
  glare = true,
  onClick,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState('perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const updateTilt = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (clientX - rect.left) / rect.width;
    const py = (clientY - rect.top) / rect.height;

    const rotY = (px - 0.5) * 2 * maxTilt;
    const rotX = (0.5 - py) * 2 * maxTilt;

    setTransform(
      `perspective(950px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.018, 1.018, 1.018)`
    );
    setGlarePos({ x: px * 100, y: py * 100, opacity: 0.24 });
  };

  const resetTilt = () => {
    setIsHovering(false);
    setTransform('perspective(950px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
    setGlarePos((g) => ({ ...g, opacity: 0 }));
  };

  return (
    <div
      ref={ref}
      onClick={onClick}
      onPointerMove={(e) => {
        // Only run 3D mouse tilt on desktop pointers — never hijack mobile finger scrolling!
        if (e.pointerType === 'mouse' && maxTilt > 0) {
          setIsHovering(true);
          updateTilt(e.clientX, e.clientY);
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') resetTilt();
      }}
      onPointerCancel={resetTilt}
      style={{
        transform: isHovering ? transform : undefined,
        transformStyle: isHovering ? 'preserve-3d' : undefined,
        backfaceVisibility: isHovering ? 'hidden' : undefined,
        transition: isHovering
          ? 'transform 80ms ease-out'
          : 'transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`relative ${className}`}
    >
      {children}

      {glare && isHovering && (
        <div
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-20"
          style={{
            opacity: glarePos.opacity,
            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,250,210,0.72), rgba(255,200,90,0.18) 34%, transparent 68%)`,
          }}
        />
      )}
    </div>
  );
};
