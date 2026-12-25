/**
 * Builds the signature overhead warm golden Christmas starlight canopies
 * directly inspired by the user's Alpine town reference photograph:
 * - Sweeping arched & scalloped light curtains spanning between historic walls
 * - Five crisp luminous 5-pointed outline stars hanging from every canopy
 *   (1 large hero center star, 2 flanking medium stars, 2 upper side stars)
 * - Cascading vertical fairy-light curtain drops framing both facades with
 *   suspended side stars
 * - Cascading ignition wave when pressing "Encender las luces"
 */

import * as THREE from 'three';

export interface ChristmasLightsResult {
  group: THREE.Group;
  update: (elapsed: number, waveProgress: number) => void;
  dispose: () => void;
}

const C_STAR_CORE = new THREE.Color('#FFF7DC');
const C_STAR_GOLD = new THREE.Color('#FFD978');
const C_CURTAIN_GOLD = new THREE.Color('#FFCA6B');
const C_CURTAIN_WARM = new THREE.Color('#FFE8AD');

export function buildChristmasLightsVault(): ChristmasLightsResult {
  const group = new THREE.Group();

  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const phases: number[] = [];
  const bayIndices: number[] = [];
  const wireVerts: number[] = [];

  const addBulb = (
    x: number,
    y: number,
    z: number,
    col: THREE.Color,
    size: number,
    bayIdx: number,
  ) => {
    positions.push(x, y, z);
    colors.push(col.r, col.g, col.b);
    sizes.push(size);
    phases.push(Math.random() * Math.PI * 2);
    bayIndices.push(bayIdx);
  };

  const addWireSeg = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
  ) => {
    lineVertsPush(x1, y1, z1, x2, y2, z2);
  };

  const lineVertsPush = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
  ) => {
    wireVerts.push(x1, y1, z1, x2, y2, z2);
  };

  // Draws a crisp double-outlined glowing 5-pointed hanging Christmas star!
  const addFivePointStar = (
    cx: number,
    cy: number,
    cz: number,
    outerR: number,
    innerR: number,
    bayIdx: number,
  ) => {
    const verts: [number, number][] = [];
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      verts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }
    const segSamples = 5;
    for (let i = 0; i < 10; i++) {
      const [x0, y0] = verts[i];
      const [x1, y1] = verts[(i + 1) % 10];
      addWireSeg(x0, y0, cz, x1, y1, cz);
      for (let s = 0; s < segSamples; s++) {
        const f = s / segSamples;
        const bx = x0 + (x1 - x0) * f;
        const by = y0 + (y1 - y0) * f;
        addBulb(bx, by, cz, s === 0 ? C_STAR_CORE : C_STAR_GOLD, 0.34, bayIdx);
      }
    }
    // Delicate inner concentric outline star for rich bright sparkle
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = (i % 2 === 0 ? outerR : innerR) * 0.62;
      addBulb(
        cx + Math.cos(ang) * r,
        cy + Math.sin(ang) * r,
        cz,
        C_STAR_CORE,
        0.24,
        bayIdx,
      );
    }
  };

  // Canopy profile y(x) matching the photo's arched center + scalloped side swoops!
  const spanHalf = 4.95;
  const topCableY = 10.6;
  const profileY = (x: number): number => {
    const u = Math.abs(x) / spanHalf; // 0 center -> 1 wall
    if (u < 0.42) {
      // Gentle arched central canopy bay
      const t = u / 0.42;
      return 10.25 - t * t * 0.9;
    } else {
      // Graceful curved swoop dipping near sides and climbing to facade corners
      const t = (u - 0.42) / 0.58;
      return 9.35 - Math.sin(t * Math.PI) * 0.72 + t * 1.15;
    }
  };

  // 7 Graceful overhead Alpine starlight canopies down the street
  const numBays = 7;
  const startZ = 15.5;
  const baySpacing = 10.2;

  for (let b = 0; b < numBays; b++) {
    const z = startZ - b * baySpacing;
    const normBay = b / (numBays - 1);

    // Subtle horizontal steel support wire across upper walls
    addWireSeg(-spanHalf, topCableY, z, spanHalf, topCableY, z);

    // Primary arched scalloped fairy-light drape + hanging curtain icicles
    const steps = 46;
    let prevX = -spanHalf;
    let prevY = profileY(-spanHalf);
    for (let i = 0; i <= steps; i++) {
      const x = -spanHalf + (i / steps) * (spanHalf * 2);
      const y = profileY(x);
      addBulb(x, y, z, i % 2 === 0 ? C_STAR_CORE : C_CURTAIN_GOLD, 0.28, normBay);
      if (i > 0) addWireSeg(prevX, prevY, z, x, y, z);
      prevX = x;
      prevY = y;

      // Dense hanging vertical curtain strands beneath the swoops
      const absU = Math.abs(x) / spanHalf;
      const dropLen =
        absU > 0.78
          ? 2.85 + Math.sin(i * 1.3) * 0.45 // tall side drapes along walls!
          : absU < 0.36
            ? 0.95 + (0.36 - absU) * 0.6 + (i % 3) * 0.28
            : 0.7 + (i % 2) * 0.35;
      const strandBulbs = Math.max(3, Math.floor(dropLen / 0.36));
      for (let k = 1; k <= strandBulbs; k++) {
        const dy = y - (k / strandBulbs) * dropLen;
        addBulb(
          x + (Math.random() - 0.5) * 0.04,
          dy,
          z,
          k === strandBulbs ? C_STAR_CORE : C_CURTAIN_WARM,
          k === strandBulbs ? 0.2 : 0.14,
          normBay,
        );
      }

      // Vertical suspension drops up to top wire
      if (i % 5 === 0) {
        addWireSeg(x, y, z, x, topCableY, z);
      }
    }

    // Secondary parallel scalloped ribbon slightly below for lush depth
    for (let i = 0; i <= 32; i++) {
      const x = -spanHalf + (i / 32) * (spanHalf * 2);
      const y = profileY(x) - 0.28 - Math.sin((i / 32) * Math.PI * 3) * 0.18;
      addBulb(x, y, z + 0.08, C_CURTAIN_GOLD, 0.19, normBay);
    }

    // 5 Luminous Hanging Five-Pointed Stars across each canopy!
    // Center Hero Star
    addWireSeg(0, profileY(0), z, 0, 8.92, z);
    addFivePointStar(0, 8.55, z, 0.72, 0.3, normBay);

    // Mid Flanking Stars
    for (const sx of [-1, 1]) {
      const mx = sx * 2.15;
      addWireSeg(mx, profileY(mx), z, mx, 8.45, z);
      addFivePointStar(mx, 8.05, z, 0.48, 0.2, normBay);

      // Upper Outer Accent Stars
      const ux = sx * 3.65;
      addWireSeg(ux, topCableY, z, ux, 9.75, z);
      addFivePointStar(ux, 9.52, z, 0.36, 0.15, normBay);

      // Vertical Side Wall Curtain Drops with low hanging stars
      const wx = sx * (spanHalf - 0.38);
      addWireSeg(wx, 10.4, z, wx, 6.75, z);
      addFivePointStar(wx, 6.45, z, 0.34, 0.14, normBay);
    }
  }

  // Subtle dark wire frame visible at dusk even before lights blaze on
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wireVerts, 3));
  const wireMat = new THREE.LineBasicMaterial({
    color: '#A9B2C9',
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
  group.add(wireMesh);

  // GPU ShaderMaterial Points for all warm golden stars & curtain bulbs
  const bulbGeo = new THREE.BufferGeometry();
  bulbGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bulbGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  bulbGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  bulbGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  bulbGeo.setAttribute('aBayIndex', new THREE.Float32BufferAttribute(bayIndices, 1));

  const bulbMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWave: { value: 0.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aBayIndex;
      uniform float uTime;
      uniform float uWave;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vIntensity;

      void main() {
        float lit = smoothstep(aBayIndex - 0.14, aBayIndex + 0.05, uWave * 1.18 - 0.05);
        float idleGlow = 0.2 + 0.06 * sin(uTime * 1.5 + aPhase);
        float twinkle = 0.88 + 0.16 * sin(uTime * 2.9 + aPhase * 1.6);
        vColor = mix(vec3(0.84, 0.8, 0.72), aColor, mix(0.35, 1.0, lit));
        vIntensity = mix(idleGlow, 1.12 * twinkle, lit);

        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.0, -mvPos.z);
        gl_PointSize = clamp(aSize * mix(0.8, 1.32, lit) * uPixelRatio * (350.0 / dist), 1.8, 38.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vIntensity;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * d * 28.0);
        float halo = exp(-d * d * 5.8) * 0.65;
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), core * 0.74);
        gl_FragColor = vec4(col, clamp((core + halo) * vIntensity, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const bulbPoints = new THREE.Points(bulbGeo, bulbMat);
  bulbPoints.frustumCulled = false;
  group.add(bulbPoints);

  return {
    group,
    update: (elapsed: number, waveProgress: number) => {
      bulbMat.uniforms.uTime.value = elapsed;
      bulbMat.uniforms.uWave.value = waveProgress;
      wireMat.opacity = THREE.MathUtils.lerp(0.22, 0.1, waveProgress);
    },
    dispose: () => {
      wireGeo.dispose();
      wireMat.dispose();
      bulbGeo.dispose();
      bulbMat.dispose();
    },
  };
}
