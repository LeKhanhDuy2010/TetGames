import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const MOBILE_LANTERNS = [
  { id: 0, left: '3%', size: 52, dur: '17s', delay: '-2s', sway: '16px', op: 0.94, glyph: '福' },
  { id: 1, left: '78%', size: 58, dur: '19s', delay: '-9s', sway: '-18px', op: 0.96, glyph: '祿' },
  { id: 2, left: '18%', size: 36, dur: '22s', delay: '-14s', sway: '13px', op: 0.74, glyph: '春' },
  { id: 3, left: '64%', size: 40, dur: '20s', delay: '-5s', sway: '-14px', op: 0.78, glyph: '壽' },
  { id: 4, left: '84%', size: 38, dur: '21s', delay: '-11s', sway: '-11px', op: 0.76, glyph: '福' },
  { id: 5, left: '9%', size: 44, dur: '18s', delay: '-7s', sway: '17px', op: 0.85, glyph: '財' },
];

const MOBILE_PETALS = [
  { left: '8%', dur: '11s', delay: '-1s', color: '#fde047', size: 7 },
  { left: '22%', dur: '14s', delay: '-6s', color: '#fda4af', size: 6 },
  { left: '38%', dur: '12s', delay: '-3s', color: '#fcd34d', size: 6 },
  { left: '54%', dur: '15s', delay: '-9s', color: '#f9a8d4', size: 7 },
  { left: '70%', dur: '13s', delay: '-5s', color: '#fde047', size: 5 },
  { left: '84%', dur: '11.5s', delay: '-8s', color: '#fda4af', size: 6 },
  { left: '92%', dur: '14.5s', delay: '-2s', color: '#fbbf24', size: 6 },
  { left: '15%', dur: '13.5s', delay: '-10s', color: '#f9a8d4', size: 5 },
  { left: '62%', dur: '12.5s', delay: '-4s', color: '#fde047', size: 7 },
];

const MOBILE_SPARKS = [
  { left: '12%', top: '14%', dur: '2.8s', delay: '0s', size: 3 },
  { left: '78%', top: '18%', dur: '3.4s', delay: '-1.1s', size: 4 },
  { left: '32%', top: '26%', dur: '2.5s', delay: '-0.6s', size: 2.5 },
  { left: '88%', top: '42%', dur: '3.1s', delay: '-1.9s', size: 3 },
  { left: '18%', top: '58%', dur: '2.9s', delay: '-0.8s', size: 3 },
  { left: '72%', top: '68%', dur: '3.6s', delay: '-2.2s', size: 3.5 },
  { left: '48%', top: '12%', dur: '3.2s', delay: '-1.5s', size: 2.5 },
  { left: '8%', top: '76%', dur: '2.7s', delay: '-0.4s', size: 2.5 },
];

interface AirRipple {
  id: number;
  x: number;
  y: number;
}

const MobileFestivalSky: React.FC = () => {
  const [ripples, setRipples] = useState<AirRipple[]>([]);
  const outerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const innerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const physicsRef = useRef(
    MOBILE_LANTERNS.map(() => ({ ox: 0, oy: 0, vx: 0, vy: 0 }))
  );

  // Real-time 2D spring-repulsion air physics on hover / touch-drag / tap (zero React re-renders!)
  useEffect(() => {
    const pointer = { x: -9999, y: -9999, active: false, lastBurst: 0 };
    const RADIUS = 115;

    const pushFromPoint = (px: number, py: number, strength: number) => {
      outerRefs.current.forEach((el, i) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height * 0.42;
        const dx = cx - px;
        const dy = cy - py;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < RADIUS) {
          const factor = (1 - dist / RADIUS) * strength;
          const p = physicsRef.current[i];
          p.vx += (dx / dist) * factor;
          p.vy += (dy / dist) * factor * 0.55;
        }
      });
    };

    const spawnRipple = (x: number, y: number) => {
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-3), { id, x, y }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 900);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pushFromPoint(e.clientX, e.clientY, 1.35);
    };

    const onPointerDown = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pushFromPoint(e.clientX, e.clientY, 4.2);

      // Only spawn ripple if user tapped near a lantern
      let hitLantern = false;
      outerRefs.current.forEach((el) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const dist = Math.hypot(rect.left + rect.width / 2 - e.clientX, rect.top + rect.height * 0.42 - e.clientY);
        if (dist < 78) hitLantern = true;
      });
      if (hitLantern) spawnRipple(e.clientX, e.clientY);
    };

    const onPointerUp = () => {
      pointer.active = false;
    };

    let rafId = 0;
    const step = () => {
      if (pointer.active) {
        pushFromPoint(pointer.x, pointer.y, 0.55);
      }

      physicsRef.current.forEach((p, i) => {
        // Gentle spring back to natural float path + silky air damping
        p.vx -= p.ox * 0.011;
        p.vy -= p.oy * 0.011;
        p.vx *= 0.9;
        p.vy *= 0.9;
        p.ox = Math.max(-95, Math.min(95, p.ox + p.vx));
        p.oy = Math.max(-65, Math.min(65, p.oy + p.vy));

        const el = innerRefs.current[i];
        if (el) {
          const tilt = Math.max(-24, Math.min(24, p.vx * 3.4));
          el.style.transform = `translate3d(${p.ox.toFixed(1)}px, ${p.oy.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;
        }
      });

      rafId = window.requestAnimationFrame(step);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  return (
    <>
      {/* Back Velvet Sky + Stars + Petals */}
      <div
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(153,27,27,0.42) 0%, rgba(22,2,5,0) 58%), radial-gradient(ellipse at 50% 100%, rgba(180,83,9,0.24) 0%, rgba(22,2,5,0) 55%), linear-gradient(180deg, #2b040a 0%, #1a0206 55%, #0d0003 100%)',
          contain: 'strict',
        }}
        aria-hidden="true"
      >
        {MOBILE_SPARKS.map((sp, i) => (
          <span
            key={i}
            className="mobile-spark-twinkle absolute rounded-full bg-amber-200 shadow-[0_0_8px_rgba(253,224,71,0.9)]"
            style={
              {
                left: sp.left,
                top: sp.top,
                width: sp.size,
                height: sp.size,
                '--spark-dur': sp.dur,
                '--spark-delay': sp.delay,
              } as React.CSSProperties
            }
          />
        ))}

        {MOBILE_PETALS.map((p, i) => (
          <span
            key={i}
            className="mobile-petal-fall absolute top-0 rounded-full"
            style={
              {
                left: p.left,
                width: p.size,
                height: p.size * 0.72,
                backgroundColor: p.color,
                borderRadius: '60% 40% 60% 40%',
                boxShadow: `0 0 6px ${p.color}`,
                '--petal-dur': p.dur,
                '--petal-delay': p.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Top Interactive Layer: Ultra-Detailed 3D/4D Sky Lanterns with Live Air Physics! */}
      <div
        className="fixed inset-0 z-30 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        {/* True circular air-push ripple rings at exact tap point */}
        {ripples.map((r) => (
          <div
            key={r.id}
            className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 w-12 h-12"
            style={{ left: r.x, top: r.y }}
          >
            <span className="mobile-air-ripple block w-12 h-12 rounded-full border border-white/60 bg-white/10" />
            <span className="mobile-air-ripple-delayed absolute inset-0 block w-12 h-12 rounded-full border border-amber-200/50" />
          </div>
        ))}

        {MOBILE_LANTERNS.map((l, idx) => (
            <div
              key={l.id}
              ref={(el) => { outerRefs.current[idx] = el; }}
              className="mobile-lantern-float absolute top-0 pointer-events-none select-none"
              style={
                {
                  left: l.left,
                  width: l.size,
                  '--lantern-dur': l.dur,
                  '--lantern-delay': l.delay,
                  '--lantern-sway': l.sway,
                  '--lantern-op': l.op,
                  WebkitTapHighlightColor: 'transparent',
                } as React.CSSProperties
              }
            >
              {/* Inner physics wrapper: reacts to hover, swipe & tap in real time! */}
              <div ref={(el) => { innerRefs.current[idx] = el; }}>
              <svg viewBox="0 0 76 116" className="w-full h-auto overflow-visible drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]">
                <defs>
                  {/* Multi-layered 3D silk volume gradient */}
                  <radialGradient id={`mlGlow${l.id}`} cx="42%" cy="38%" r="60%">
                    <stop offset="0%" stopColor="#fff7be" stopOpacity="0.98" />
                    <stop offset="22%" stopColor="#fde047" stopOpacity="0.92" />
                    <stop offset="48%" stopColor="#f97316" stopOpacity="0.92" />
                    <stop offset="76%" stopColor="#dc2626" stopOpacity="0.96" />
                    <stop offset="100%" stopColor="#5b0b0b" stopOpacity="1" />
                  </radialGradient>
                  {/* Outer atmospheric warm halo */}
                  <radialGradient id={`mlHalo${l.id}`} cx="50%" cy="46%" r="50%">
                    <stop offset="0%" stopColor="#fef08a" stopOpacity="0.52" />
                    <stop offset="48%" stopColor="#f59e0b" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                  </radialGradient>
                  {/* Metallic brass cap gradient */}
                  <linearGradient id={`mlBrass${l.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#78350f" />
                    <stop offset="25%" stopColor="#fde047" />
                    <stop offset="52%" stopColor="#fff7d6" />
                    <stop offset="78%" stopColor="#d97706" />
                    <stop offset="100%" stopColor="#451a03" />
                  </linearGradient>
                  {/* Silk specular sheen */}
                  <linearGradient id={`mlSheen${l.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                    <stop offset="45%" stopColor="#fef08a" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Atmospheric warm halo */}
                <circle cx="38" cy="44" r="35" fill={`url(#mlHalo${l.id})`} className="mobile-lantern-candle" />

                {/* Top hanging wire loop */}
                <path d="M33 10 Q38 1 43 10" fill="none" stroke={`url(#mlBrass${l.id})`} strokeWidth="2" />
                <circle cx="38" cy="4" r="2" fill="#fef08a" stroke="#92400e" strokeWidth="0.7" />

                {/* Ornate top brass crown */}
                <path d="M24 14 Q38 9 52 14 L50 19 Q38 15.5 26 19 Z" fill={`url(#mlBrass${l.id})`} stroke="#78350f" strokeWidth="0.9" />
                {[28, 33, 38, 43, 48].map((rx) => (
                  <circle key={rx} cx={rx} cy="15.5" r="0.9" fill="#fef9c3" />
                ))}

                {/* Sculpted 3D spherical silk body */}
                <ellipse cx="38" cy="44" rx="25" ry="27" fill={`url(#mlGlow${l.id})`} stroke="#fbbf24" strokeWidth="1.2" strokeOpacity="0.75" />

                {/* Curved 3D bamboo ribs for real depth */}
                <ellipse cx="38" cy="44" rx="19" ry="26.5" fill="none" stroke="#991b1b" strokeWidth="0.8" opacity="0.42" />
                <ellipse cx="38" cy="44" rx="12" ry="26.8" fill="none" stroke="#fef08a" strokeWidth="0.9" opacity="0.45" />
                <ellipse cx="38" cy="44" rx="5.5" ry="27" fill="none" stroke="#fef08a" strokeWidth="0.7" opacity="0.3" />
                <line x1="13" y1="44" x2="63" y2="44" stroke="#f59e0b" strokeWidth="0.7" opacity="0.32" />

                {/* Glossy specular arc reflection */}
                <path d="M21 30 Q26 20 36 21" fill="none" stroke={`url(#mlSheen${l.id})`} strokeWidth="4" strokeLinecap="round" />

                {/* Inner warm breathing candle core */}
                <ellipse cx="38" cy="45" rx="9" ry="11" fill="#fffbeb" opacity="0.52" className="mobile-lantern-candle" />

                {/* Traditional gold medallion emblem */}
                <circle cx="38" cy="44" r="9.5" fill="#7f1d1d" fillOpacity="0.42" stroke="#fde047" strokeWidth="1.1" strokeOpacity="0.85" />
                <text
                  x="38"
                  y="48"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="900"
                  fill="#fef08a"
                  style={{ fontFamily: 'serif' }}
                >
                  {l.glyph}
                </text>

                {/* Ornate bottom brass collar */}
                <path d="M26 69 Q38 72.5 50 69 L51 74.5 Q38 77.5 25 74.5 Z" fill={`url(#mlBrass${l.id})`} stroke="#78350f" strokeWidth="0.9" />
                {[28, 33, 38, 43, 48].map((rx) => (
                  <circle key={rx} cx={rx} cy="72.5" r="0.9" fill="#fef9c3" />
                ))}

                {/* Layered silk tassel with ornate gold & jade beads */}
                <line x1="38" y1="76" x2="38" y2="87" stroke="#facc15" strokeWidth="2.2" />
                <circle cx="38" cy="83" r="3.2" fill="#dc2626" stroke="#fde047" strokeWidth="1" />
                <circle cx="38" cy="88" r="2.2" fill="#10b981" stroke="#fef08a" strokeWidth="0.8" />
                {/* Fanned golden tassel strands */}
                <path d="M38 90 L33 109 M38 90 L35.5 112 M38 90 L38 114 M38 90 L40.5 112 M38 90 L43 109" stroke="#facc15" strokeWidth="1.4" strokeLinecap="round" opacity="0.92" />
                <path d="M38 90 L34.5 107 M38 90 L41.5 107" stroke="#f59e0b" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
              </svg>
              </div>
            </div>
        ))}
      </div>
    </>
  );
};

interface LanternItem {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  speedY: number;
  swayOffset: number;
  swayAmp: number;
  rotSpeed: number;
}

interface CoinItem {
  mesh: THREE.Group;
  baseX: number;
  baseY: number;
  speedY: number;
  spinX: number;
  spinY: number;
  phase: number;
}

interface FireworkBurst {
  points: THREE.Points;
  velocities: Float32Array;
  age: number;
  maxAge: number;
  material: THREE.PointsMaterial;
  geometry: THREE.BufferGeometry;
}

function createGlowTexture(colorInner: string, colorOuter: string): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, colorInner);
  grad.addColorStop(0.35, colorOuter);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const TetScene3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [isMobileView, setIsMobileView] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const check = () => setIsMobileView(window.innerWidth < 768);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (isMobileView) return;
    const container = mountRef.current;
    if (!container) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const isMobile = width < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: !isMobile,
        powerPreference: isMobile ? 'default' : 'high-performance',
      });
    } catch {
      // Graceful fallback if WebGL is unavailable on an older device
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    if (isMobile) {
      renderer.setClearColor(0x160205, 1);
    }
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    if (isMobile) {
      scene.background = new THREE.Color(0x160205);
    }
    scene.fog = new THREE.FogExp2(0x1b0206, 0.028);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 140);
    camera.position.set(0, 0, 20);

    // ===== Dramatic Festival Lighting =====
    const ambient = new THREE.AmbientLight(0xffcbb8, 1.1);
    scene.add(ambient);

    const keyGold = new THREE.PointLight(0xffd166, 140, 80, 1.3);
    keyGold.position.set(8, 12, 18);
    scene.add(keyGold);

    const fillCrimson = new THREE.PointLight(0xff4d6d, 95, 65, 1.4);
    fillCrimson.position.set(-14, -4, 14);
    scene.add(fillCrimson);

    const rimEmerald = new THREE.PointLight(0x34d399, 45, 50, 1.5);
    rimEmerald.position.set(0, -12, 8);
    scene.add(rimEmerald);

    // Shared textures & materials
    const sparkTex = createGlowTexture('rgba(255,255,240,1)', 'rgba(255,190,60,0.45)');
    const lanternHaloTex = createGlowTexture('rgba(255,210,110,0.85)', 'rgba(255,60,40,0.18)');
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x6b3e00,
      emissiveIntensity: 0.25,
    });
    const silkMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xff4512,
      emissiveIntensity: 0.55,
      roughness: 0.45,
      metalness: 0.05,
    });
    const innerGlowMat = new THREE.MeshBasicMaterial({
      color: 0xffe49c,
    });

    // ===== 1. Sculpted 3D Sky Lanterns =====
    const lanternGeo = new THREE.SphereGeometry(0.92, 18, 14);
    lanternGeo.scale(0.88, 1.15, 0.88);
    const capGeo = new THREE.CylinderGeometry(0.38, 0.44, 0.16, 14);
    const tasselGeo = new THREE.CylinderGeometry(0.04, 0.1, 0.72, 8);
    const coreGeo = new THREE.SphereGeometry(0.45, 10, 10);

    const lanterns: LanternItem[] = [];
    const lanternCount = isMobile ? 8 : 20;

    for (let i = 0; i < lanternCount; i++) {
      const group = new THREE.Group();

      const body = new THREE.Mesh(lanternGeo, silkMat);
      group.add(body);

      const core = new THREE.Mesh(coreGeo, innerGlowMat);
      group.add(core);

      const topCap = new THREE.Mesh(capGeo, brassMat);
      topCap.position.y = 1.02;
      group.add(topCap);

      const botCap = new THREE.Mesh(capGeo, brassMat);
      botCap.position.y = -1.02;
      group.add(botCap);

      const tassel = new THREE.Mesh(tasselGeo, brassMat);
      tassel.position.y = -1.45;
      group.add(tassel);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: lanternHaloTex,
          blending: isMobile ? THREE.NormalBlending : THREE.AdditiveBlending,
          transparent: true,
          opacity: isMobile ? 0.5 : 0.78,
          depthWrite: false,
        })
      );
      const haloSize = isMobile ? 3.4 : 5.6;
      halo.scale.set(haloSize, haloSize, 1);
      group.add(halo);

      // On portrait phones the visible X frustum is narrow (~[-6, +6])! Keep lanterns INSIDE screen & safely behind camera!
      const baseX = isMobile
        ? (Math.random() - 0.5) * 10
        : i < 10
          ? (i % 2 === 0 ? -1 : 1) * (9 + Math.random() * 13)
          : (Math.random() - 0.5) * 40;
      const baseY = (Math.random() - 0.5) * (isMobile ? 24 : 28);
      const z = isMobile ? -14 + Math.random() * 9 : -16 + Math.random() * 24;
      const s = isMobile ? 0.8 + Math.random() * 0.45 : 0.78 + Math.random() * 0.85;

      group.position.set(baseX, baseY, z);
      group.scale.setScalar(s);
      scene.add(group);

      lanterns.push({
        group,
        baseX,
        baseY,
        speedY: 0.008 + Math.random() * 0.014,
        swayOffset: Math.random() * Math.PI * 2,
        swayAmp: 0.45 + Math.random() * 0.65,
        rotSpeed: (Math.random() - 0.5) * 0.008,
      });
    }

    // ===== 2. Spinning Metallic 3D Gold Coins =====
    const coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.1, 20);
    coinGeo.rotateX(Math.PI / 2);
    const holeGeo = new THREE.BoxGeometry(0.26, 0.26, 0.12);
    const coinHoleMat = new THREE.MeshBasicMaterial({ color: 0x3b070e });

    const coins: CoinItem[] = [];
    const coinCount = isMobile ? 7 : 18;

    for (let i = 0; i < coinCount; i++) {
      const mesh = new THREE.Group();
      const disc = new THREE.Mesh(coinGeo, brassMat);
      mesh.add(disc);
      const hole = new THREE.Mesh(holeGeo, coinHoleMat);
      mesh.add(hole);

      const baseX = (Math.random() - 0.5) * (isMobile ? 10 : 38);
      const baseY = (Math.random() - 0.5) * 26;
      const z = isMobile ? -8 + Math.random() * 14 : -12 + Math.random() * 22;
      const s = 0.6 + Math.random() * 0.55;
      mesh.position.set(baseX, baseY, z);
      mesh.scale.setScalar(s);
      scene.add(mesh);

      coins.push({
        mesh,
        baseX,
        baseY,
        speedY: 0.012 + Math.random() * 0.016,
        spinX: 0.01 + Math.random() * 0.02,
        spinY: 0.015 + Math.random() * 0.028,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // ===== 3. Swirling 3D Blossom & Gold Stardust Vortex =====
    const petalCount = isMobile ? 80 : 240;
    const petalPos = new Float32Array(petalCount * 3);
    const petalColors = new Float32Array(petalCount * 3);
    const palette = [
      new THREE.Color(0xffd54f), // apricot gold
      new THREE.Color(0xff8fab), // peach blossom
      new THREE.Color(0xfde047), // bright yellow
      new THREE.Color(0xff4d6d), // festive rose
    ];

    for (let i = 0; i < petalCount; i++) {
      petalPos[i * 3] = (Math.random() - 0.5) * 48;
      petalPos[i * 3 + 1] = (Math.random() - 0.5) * 34;
      petalPos[i * 3 + 2] = -26 + Math.random() * 40;
      const col = palette[Math.floor(Math.random() * palette.length)];
      petalColors[i * 3] = col.r;
      petalColors[i * 3 + 1] = col.g;
      petalColors[i * 3 + 2] = col.b;
    }

    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
    petalGeo.setAttribute('color', new THREE.BufferAttribute(petalColors, 3));
    const petalMat = new THREE.PointsMaterial({
      size: width < 640 ? 0.52 : 0.62,
      map: sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const petals = new THREE.Points(petalGeo, petalMat);
    scene.add(petals);

    // ===== 4. Periodic 3D Fireworks Bursts =====
    const fireworks: FireworkBurst[] = [];
    const fwColors = [0xffd700, 0xff4d6d, 0x34d399, 0xfbbf24, 0xf472b6, 0xfff3b0];

    const spawnFirework = () => {
      if (fireworks.length >= (isMobile ? 2 : 4)) return;
      const count = isMobile ? 45 : 100;
      const positions = new Float32Array(count * 3);
      const velocities = new Float32Array(count * 3);

      const ox = (Math.random() - 0.5) * (isMobile ? 9 : 28);
      const oy = 3 + Math.random() * (isMobile ? 8 : 9);
      const oz = isMobile ? -12 + Math.random() * 8 : -18 + Math.random() * 14;

      for (let i = 0; i < count; i++) {
        positions[i * 3] = ox;
        positions[i * 3 + 1] = oy;
        positions[i * 3 + 2] = oz;

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 0.08 + Math.random() * 0.14;
        velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        velocities[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed;
        velocities[i * 3 + 2] = Math.cos(phi) * speed;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({
        size: 0.65,
        color: fwColors[Math.floor(Math.random() * fwColors.length)],
        map: sparkTex,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);
      fireworks.push({ points, velocities, age: 0, maxAge: 95 + Math.random() * 35, material, geometry });
    };

    // Launch immediate welcome fireworks burst!
    spawnFirework();
    setTimeout(spawnFirework, 450);

    const onClickLaunch = () => {
      spawnFirework();
    };
    window.addEventListener('pointerdown', onClickLaunch, { passive: true });

    // ===== Pointer & Scroll 3D Camera Controls =====
    let targetCamX = 0;
    let targetCamY = 0;
    let targetCamZ = 22;

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetCamX = nx * 4.2;
      targetCamY = -ny * 2.6;
    };

    const onScroll = () => {
      if (isMobile) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const frac = window.scrollY / maxScroll;
      targetCamZ = 22 - frac * 8.5;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    // ===== Animation Loop =====
    let rafId = 0;
    let frame = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      frame += 1;

      const t = frame * 0.016;

      // Smooth 3D camera glide
      camera.position.x += (targetCamX - camera.position.x) * 0.045;
      camera.position.y += (targetCamY - camera.position.y) * 0.045;
      camera.position.z += (targetCamZ - camera.position.z) * 0.05;
      camera.lookAt(0, 0, -6);

      // Float & sway sky lanterns
      for (const l of lanterns) {
        l.group.position.y += l.speedY;
        l.group.position.x = l.baseX + Math.sin(t + l.swayOffset) * l.swayAmp;
        l.group.rotation.y += l.rotSpeed;
        l.group.rotation.z = Math.sin(t * 1.1 + l.swayOffset) * 0.09;
        if (l.group.position.y > 18) {
          l.group.position.y = -18;
        }
      }

      // Spin & drift gold coins
      for (const c of coins) {
        c.mesh.position.y += c.speedY;
        c.mesh.position.x = c.baseX + Math.cos(t * 0.8 + c.phase) * 0.55;
        c.mesh.rotation.x += c.spinX;
        c.mesh.rotation.y += c.spinY;
        if (c.mesh.position.y > 16) {
          c.mesh.position.y = -16;
        }
      }

      // Swirl 3D blossom stardust
      const arr = petalGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < petalCount; i++) {
        arr[i * 3 + 1] -= 0.032;
        arr[i * 3] += Math.sin(t + i * 0.35) * 0.01;
        if (arr[i * 3 + 1] < -17) {
          arr[i * 3 + 1] = 17;
        }
      }
      petalGeo.attributes.position.needsUpdate = true;

      // Spawn periodic fireworks
      if (frame % 115 === 0) {
        spawnFirework();
      }

      // Update active fireworks
      for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i];
        fw.age += 1;
        const pos = fw.geometry.attributes.position.array as Float32Array;
        const count = pos.length / 3;
        for (let j = 0; j < count; j++) {
          pos[j * 3] += fw.velocities[j * 3];
          pos[j * 3 + 1] += fw.velocities[j * 3 + 1];
          pos[j * 3 + 2] += fw.velocities[j * 3 + 2];
          fw.velocities[j * 3] *= 0.975;
          fw.velocities[j * 3 + 1] = fw.velocities[j * 3 + 1] * 0.975 - 0.0022;
          fw.velocities[j * 3 + 2] *= 0.975;
        }
        fw.geometry.attributes.position.needsUpdate = true;
        fw.material.opacity = Math.max(0, 1 - fw.age / fw.maxAge);

        if (fw.age >= fw.maxAge) {
          scene.remove(fw.points);
          fw.geometry.dispose();
          fw.material.dispose();
          fireworks.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onClickLaunch);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);

      fireworks.forEach((fw) => {
        scene.remove(fw.points);
        fw.geometry.dispose();
        fw.material.dispose();
      });
      petalGeo.dispose();
      petalMat.dispose();
      lanternGeo.dispose();
      capGeo.dispose();
      tasselGeo.dispose();
      coreGeo.dispose();
      coinGeo.dispose();
      holeGeo.dispose();
      brassMat.dispose();
      silkMat.dispose();
      innerGlowMat.dispose();
      coinHoleMat.dispose();
      sparkTex.dispose();
      lanternHaloTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isMobileView]);

  if (isMobileView) {
    return <MobileFestivalSky />;
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{ transform: 'translateZ(0)', contain: 'strict' }}
      aria-hidden="true"
    />
  );
};

