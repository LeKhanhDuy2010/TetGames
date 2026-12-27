import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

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

  useEffect(() => {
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
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{ transform: 'translateZ(0)', contain: 'strict' }}
      aria-hidden="true"
    />
  );
};

