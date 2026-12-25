/**
 * Interactive 3D Fireworks System.
 * Renders pooled ascending rocket shells and colorful multi-pattern explosions
 * (peony spheres, rings, willow cascades, and double-core bursts) over the
 * distant snowy mountain using a single GPU-friendly THREE.Points draw call.
 */

import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  isRocket: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
  drag: number;
  r: number;
  g: number;
  b: number;
  targetY: number;
  paletteIndex: number;
  sparkle: number;
}

const MAX_PARTICLES = 3400;

const FIREWORK_PALETTES: [string, string][] = [
  ['#FFD94A', '#FFF4C2'], // festive gold
  ['#FF3B5C', '#FF9EAA'], // ruby crimson
  ['#33B5FF', '#A8E5FF'], // sapphire sky
  ['#42E695', '#B9FCD8'], // emerald mint
  ['#FF8A2B', '#FFE0A3'], // tangerine amber
  ['#C57BFF', '#F0D4FF'], // royal lilac
];

export interface FireworksCallbacks {
  onLaunch?: () => void;
  onBurst?: (power: number) => void;
}

export interface FireworksSystem {
  group: THREE.Group;
  launchTo: (targetWorld: THREE.Vector3, paletteIdx?: number) => void;
  launchRandomOverMountain: () => void;
  update: (dt: number) => void;
  dispose: () => void;
}

export function buildFireworksSystem(
  callbacks: FireworksCallbacks = {},
): FireworksSystem {
  const group = new THREE.Group();

  const pool: ParticleSlot[] = new Array(MAX_PARTICLES);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    pool[i] = {
      active: false,
      isRocket: false,
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      size: 1,
      gravity: 0,
      drag: 0.98,
      r: 1,
      g: 1,
      b: 1,
      targetY: 0,
      paletteIndex: 0,
      sparkle: 0,
    };
  }

  let writeCursor = 0;
  const allocSlot = (): ParticleSlot => {
    // Prefer inactive slot starting from writeCursor; overwrite oldest if full
    for (let k = 0; k < 64; k++) {
      const idx = (writeCursor + k) % MAX_PARTICLES;
      if (!pool[idx].active) {
        writeCursor = (idx + 1) % MAX_PARTICLES;
        return pool[idx];
      }
    }
    const s = pool[writeCursor];
    writeCursor = (writeCursor + 1) % MAX_PARTICLES;
    return s;
  };

  const positions = new Float32Array(MAX_PARTICLES * 3);
  const colors = new Float32Array(MAX_PARTICLES * 3);
  const sizes = new Float32Array(MAX_PARTICLES);
  const alphas = new Float32Array(MAX_PARTICLES);

  for (let i = 0; i < MAX_PARTICLES; i++) {
    positions[i * 3 + 1] = -999;
    alphas[i] = 0;
    sizes[i] = 0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(10.0, -mvPos.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (680.0 / dist), 1.5, 42.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.01) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * d * 24.0);
        float halo = exp(-d * d * 5.4) * 0.72;
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), core * 0.75);
        gl_FragColor = vec4(col, (core + halo) * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  group.add(points);

  const tmpA = new THREE.Color();
  const tmpB = new THREE.Color();

  const spawnTrailSpark = (x: number, y: number, z: number, r: number, g: number, b: number) => {
    const s = allocSlot();
    s.active = true;
    s.isRocket = false;
    s.x = x + (Math.random() - 0.5) * 0.45;
    s.y = y + (Math.random() - 0.5) * 0.45;
    s.z = z + (Math.random() - 0.5) * 0.45;
    s.vx = (Math.random() - 0.5) * 2.2;
    s.vy = -2.2 - Math.random() * 2.4;
    s.vz = (Math.random() - 0.5) * 2.2;
    s.life = 0;
    s.maxLife = 0.28 + Math.random() * 0.26;
    s.size = 1.65;
    s.gravity = 3.5;
    s.drag = 0.94;
    s.r = r;
    s.g = g;
    s.b = b;
    s.sparkle = 0.3;
  };

  const explode = (cx: number, cy: number, cz: number, paletteIdx: number) => {
    const [hexA, hexB] = FIREWORK_PALETTES[paletteIdx % FIREWORK_PALETTES.length];
    const [hexC] = FIREWORK_PALETTES[(paletteIdx + 2) % FIREWORK_PALETTES.length];
    tmpA.set(hexA);
    tmpB.set(hexB);
    const tmpC = new THREE.Color(hexC);

    const style = Math.floor(Math.random() * 3); // 0 peony, 1 ring, 2 double-core willow
    const count = style === 1 ? 115 : style === 2 ? 145 : 130;

    for (let i = 0; i < count; i++) {
      const s = allocSlot();
      s.active = true;
      s.isRocket = false;
      s.x = cx;
      s.y = cy;
      s.z = cz;
      s.life = 0;

      if (style === 1) {
        // Horizontal-tilted glowing ring burst
        const ang = (i / count) * Math.PI * 2;
        const spd = 22 + Math.random() * 5.5;
        s.vx = Math.cos(ang) * spd;
        s.vy = Math.sin(ang) * spd * 0.85 + 2.5;
        s.vz = (Math.random() - 0.5) * 6;
        s.maxLife = 1.35 + Math.random() * 0.65;
        s.gravity = 9.2;
        s.drag = 0.968;
        s.size = 2.6 + Math.random() * 1.1;
        const useAlt = i % 3 === 0;
        const col = useAlt ? tmpC : tmpA;
        s.r = col.r;
        s.g = col.g;
        s.b = col.b;
        s.sparkle = 0.55;
      } else if (style === 2) {
        // Double-core willow cascade (gold weeping arcs + inner colorful core)
        const isCore = i < 42;
        const phi = Math.acos(1 - 2 * Math.random());
        const theta = Math.random() * Math.PI * 2;
        const spd = isCore
          ? 10 + Math.random() * 5
          : 20 + Math.random() * 14;
        s.vx = Math.sin(phi) * Math.cos(theta) * spd;
        s.vy = Math.cos(phi) * spd + 3;
        s.vz = Math.sin(phi) * Math.sin(theta) * spd;
        s.maxLife = isCore ? 1.1 + Math.random() * 0.35 : 1.9 + Math.random() * 0.8;
        s.gravity = isCore ? 6.5 : 13.5;
        s.drag = isCore ? 0.95 : 0.962;
        s.size = isCore ? 2.8 : 2.35 + Math.random() * 0.9;
        const col = isCore ? tmpC : Math.random() > 0.35 ? tmpA : tmpB;
        s.r = col.r;
        s.g = col.g;
        s.b = col.b;
        s.sparkle = isCore ? 0.8 : 0.45;
      } else {
        // Classic spherical peony burst with dual tones
        const phi = Math.acos(1 - 2 * Math.random());
        const theta = Math.random() * Math.PI * 2;
        const spd = 16 + Math.pow(Math.random(), 0.45) * 18;
        s.vx = Math.sin(phi) * Math.cos(theta) * spd;
        s.vy = Math.cos(phi) * spd + 2.2;
        s.vz = Math.sin(phi) * Math.sin(theta) * spd;
        s.maxLife = 1.4 + Math.random() * 0.75;
        s.gravity = 10.5;
        s.drag = 0.965;
        s.size = 2.6 + Math.random() * 1.4;
        const col = Math.random() > 0.32 ? tmpA : tmpB;
        s.r = col.r;
        s.g = col.g;
        s.b = col.b;
        s.sparkle = 0.65;
      }
    }

    // Flash core sparks
    for (let f = 0; f < 16; f++) {
      const s = allocSlot();
      s.active = true;
      s.isRocket = false;
      s.x = cx;
      s.y = cy;
      s.z = cz;
      s.vx = (Math.random() - 0.5) * 8;
      s.vy = (Math.random() - 0.5) * 8;
      s.vz = (Math.random() - 0.5) * 8;
      s.life = 0;
      s.maxLife = 0.25 + Math.random() * 0.12;
      s.size = 6.2;
      s.gravity = 0;
      s.drag = 0.92;
      s.r = 1;
      s.g = 0.98;
      s.b = 0.88;
      s.sparkle = 0;
    }

    callbacks.onBurst?.(0.75 + Math.random() * 0.35);
  };

  const launchTo = (targetWorld: THREE.Vector3, paletteIdx?: number) => {
    const pIdx =
      paletteIdx !== undefined
        ? paletteIdx
        : Math.floor(Math.random() * FIREWORK_PALETTES.length);
    const s = allocSlot();
    s.active = true;
    s.isRocket = true;
    // Launch smoothly from behind the valley ridge up to target point
    s.x = targetWorld.x + (Math.random() - 0.5) * 8;
    s.y = Math.max(12, targetWorld.y - 54);
    s.z = targetWorld.z;
    const travelTime = 0.58 + Math.random() * 0.22;
    s.vx = (targetWorld.x - s.x) / travelTime;
    s.vy = (targetWorld.y - s.y) / travelTime;
    s.vz = 0;
    s.life = 0;
    s.maxLife = travelTime;
    s.targetY = targetWorld.y;
    s.size = 3.2;
    s.gravity = 0;
    s.drag = 1;
    s.r = 1.0;
    s.g = 0.92;
    s.b = 0.65;
    s.paletteIndex = pIdx;
    s.sparkle = 0;

    callbacks.onLaunch?.();
  };

  const launchRandomOverMountain = () => {
    const tx = (Math.random() - 0.5) * 116;
    const ty = 64 + Math.random() * 38;
    const tz = -172 - Math.random() * 28;
    launchTo(new THREE.Vector3(tx, ty, tz));
  };

  return {
    group,
    launchTo,
    launchRandomOverMountain,
    update: (dt: number) => {
      const clampedDt = Math.min(dt, 0.05);
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const colAttr = geo.attributes.aColor as THREE.BufferAttribute;
      const sizeAttr = geo.attributes.aSize as THREE.BufferAttribute;
      const alphaAttr = geo.attributes.aAlpha as THREE.BufferAttribute;

      for (let i = 0; i < MAX_PARTICLES; i++) {
        const s = pool[i];
        if (!s.active) {
          if (alphaAttr.getX(i) !== 0) {
            alphaAttr.setX(i, 0);
            posAttr.setY(i, -999);
          }
          continue;
        }

        s.life += clampedDt;
        if (s.life >= s.maxLife) {
          if (s.isRocket) {
            const rx = s.x;
            const ry = s.y;
            const rz = s.z;
            const pIdx = s.paletteIndex;
            s.active = false;
            explode(rx, ry, rz, pIdx);
          } else {
            s.active = false;
            alphaAttr.setX(i, 0);
            posAttr.setY(i, -999);
          }
          continue;
        }

        const dragPow = Math.pow(s.drag, clampedDt * 60);
        s.vx *= dragPow;
        s.vy = s.vy * dragPow - s.gravity * clampedDt;
        s.vz *= dragPow;
        s.x += s.vx * clampedDt;
        s.y += s.vy * clampedDt;
        s.z += s.vz * clampedDt;

        if (s.isRocket && Math.random() < 0.85) {
          spawnTrailSpark(s.x, s.y, s.z, 1.0, 0.82, 0.45);
        }

        const t = s.life / s.maxLife;
        let alpha = s.isRocket ? 1.0 : Math.pow(1 - t, 1.45);
        if (s.sparkle > 0 && t > 0.38) {
          const flick = Math.sin(s.life * 42 + i * 1.7) > 0.15 ? 1.0 : 0.32;
          alpha *= THREE.MathUtils.lerp(1, flick, s.sparkle);
        }

        posAttr.setXYZ(i, s.x, s.y, s.z);
        colAttr.setXYZ(i, s.r, s.g, s.b);
        sizeAttr.setX(i, s.isRocket ? s.size : s.size * (1 - t * 0.48));
        alphaAttr.setX(i, alpha);
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      sizeAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
