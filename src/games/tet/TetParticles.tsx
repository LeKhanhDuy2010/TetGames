import React, { useEffect, useRef } from 'react';

interface TetParticlesProps {
  enabled?: boolean;
}

interface TetParticle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  rotation: number;
  rotSpeed: number;
  type: 'mai' | 'dao' | 'lixi' | 'sparkle';
  opacity: number;
}

const TetParticles: React.FC<TetParticlesProps> = ({ enabled = true }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles: TetParticle[] = [];
    const MAX_PARTICLES = window.innerWidth < 768 ? 20 : 35;

    const createParticle = (): TetParticle => {
      const rand = Math.random();
      let type: 'mai' | 'dao' | 'lixi' | 'sparkle' = 'mai';
      if (rand < 0.45) type = 'mai'; // Hoa mai vàng
      else if (rand < 0.8) type = 'dao'; // Hoa đào hồng
      else if (rand < 0.92) type = 'lixi'; // Phong bao lì xì
      else type = 'sparkle'; // Ánh vàng lấp lánh

      return {
        x: Math.random() * width,
        y: -20,
        size: type === 'lixi' ? Math.random() * 8 + 14 : Math.random() * 8 + 10,
        speedY: Math.random() * 1.2 + 0.6,
        speedX: (Math.random() - 0.5) * 1.0,
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 2,
        type,
        opacity: Math.random() * 0.4 + 0.6
      };
    };

    // Draw Hoa Mai (Yellow Blossom - 5 petals)
    const drawBlossom = (
      context: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
      color: string,
      centerColor: string,
      rotation: number
    ) => {
      context.save();
      context.translate(x, y);
      context.rotate((rotation * Math.PI) / 180);

      // 5 petals
      for (let i = 0; i < 5; i++) {
        context.save();
        context.rotate((i * 2 * Math.PI) / 5);
        context.beginPath();
        context.ellipse(0, -size * 0.55, size * 0.35, size * 0.5, 0, 0, Math.PI * 2);
        context.fillStyle = color;
        context.fill();
        context.restore();
      }

      // Center pistil
      context.beginPath();
      context.arc(0, 0, size * 0.25, 0, Math.PI * 2);
      context.fillStyle = centerColor;
      context.fill();

      context.restore();
    };

    // Draw Bao Li Xi (Red Envelope)
    const drawLiXi = (
      context: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
      rotation: number
    ) => {
      context.save();
      context.translate(x, y);
      context.rotate((rotation * Math.PI) / 180);

      const w = size * 0.7;
      const h = size;

      // Red packet
      context.fillStyle = '#dc2626';
      context.fillRect(-w / 2, -h / 2, w, h);

      // Gold border / flap
      context.strokeStyle = '#facc15';
      context.lineWidth = 1.5;
      context.strokeRect(-w / 2, -h / 2, w, h);

      // Gold emblem in center
      context.fillStyle = '#facc15';
      context.beginPath();
      context.arc(0, 0, size * 0.18, 0, Math.PI * 2);
      context.fill();

      context.restore();
    };

    // Initial particles
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = createParticle();
      p.y = Math.random() * height;
      particles.push(p);
    }

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotSpeed;

        if (p.y > height + 25) {
          p.y = -25;
          p.x = Math.random() * width;
        }

        ctx.globalAlpha = p.opacity;

        if (p.type === 'mai') {
          drawBlossom(ctx, p.x, p.y, p.size, '#fbbf24', '#b45309', p.rotation);
        } else if (p.type === 'dao') {
          drawBlossom(ctx, p.x, p.y, p.size, '#f472b6', '#be185d', p.rotation);
        } else if (p.type === 'lixi') {
          drawLiXi(ctx, p.x, p.y, p.size, p.rotation);
        } else {
          // Sparkle
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      animId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-10"
      style={{ width: '100%', height: '100%' }}
    />
  );
};

export default TetParticles;
