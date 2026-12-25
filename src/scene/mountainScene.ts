/**
 * Builds the majestic craggy snow-streaked Alpine mountain framed at the end of
 * the stone-arcade street:
 * - Rugged steep rocky chutes and crisp snow-covered ridges dusted with blush moonlight
 * - Dark forested lower slopes with tiny warm glowing hillside village lights
 * - Flanking valley ridges fading into horizon mist
 * - Giant illuminated Christmas tree crowning the summit with rotating 8-pointed golden star
 */

import * as THREE from 'three';
import { createGlowSpriteTexture } from './textures';

export interface MountainSceneResult {
  group: THREE.Group;
  starPeakWorldPos: THREE.Vector3;
  mountainSummitWorldPos: THREE.Vector3;
  update: (elapsed: number, treeGlowLevel: number) => void;
  dispose: () => void;
}

function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, z: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    value += amp * smoothNoise(x * freq, z * freq);
    freq *= 2.1;
    amp *= 0.48;
  }
  return value;
}

export function buildMountainAndTree(): MountainSceneResult {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Broad winter valley terrain fading naturally into the horizon
  const valleyGeo = trackGeo(new THREE.PlaneGeometry(520, 420, 48, 48));
  valleyGeo.rotateX(-Math.PI / 2);
  const vp = valleyGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < vp.count; i++) {
    const x = vp.getX(i);
    const z = vp.getZ(i);
    const distFromCenter = Math.abs(x);
    const hill =
      distFromCenter > 16
        ? Math.min(20, (distFromCenter - 16) * 0.14) * (0.6 + 0.8 * fbm(x * 0.03, z * 0.03))
        : 0;
    const drop = z < -58 ? Math.max(-18, (z + 58) * 0.25) : 0;
    vp.setY(i, Math.min(-0.18, drop) + hill - (z < -68 ? 10 : 0));
  }
  valleyGeo.computeVertexNormals();
  const valleyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#18242D',
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const valley = new THREE.Mesh(valleyGeo, valleyMat);
  valley.position.set(0, -0.25, -135);
  group.add(valley);

  // Hero Alpine Peak: sharp dramatic craggy granite ridges + snow-filled chutes
  const mtnCenterZ = -182;
  const mtnBaseY = -14;
  const mtnHeight = 64;
  const mtnRadius = 88;

  const mtnGeo = trackGeo(new THREE.ConeGeometry(mtnRadius, mtnHeight, 80, 32, false));
  const posAttr = mtnGeo.attributes.position as THREE.BufferAttribute;
  const vertColors = new Float32Array(posAttr.count * 3);

  const deepPine = new THREE.Color('#182E2D');
  const darkGranite = new THREE.Color('#303A4D');
  const slateRock = new THREE.Color('#4B5870');
  const moonSnow = new THREE.Color('#D5E3F2');
  const blushPeakSnow = new THREE.Color('#E8DAE6');
  const tempCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    let x = posAttr.getX(i);
    let y = posAttr.getY(i);
    let z = posAttr.getZ(i);

    const hNorm = (y + mtnHeight / 2) / mtnHeight;
    const radialDist = Math.hypot(x, z);

    const n1 = fbm(x * 0.052 + 2.3, z * 0.052 - 1.4);
    const n2 = fbm(x * 0.12 - 4.1, z * 0.12 + 3.2);
    const ridge = Math.pow(Math.abs(Math.sin(Math.atan2(z, x) * 6.0 + n1 * 2.6)), 0.7);
    const flankMask = Math.sin(hNorm * Math.PI);

    const expand = 1 + flankMask * (0.3 * n1 + 0.2 * ridge - 0.1);
    if (radialDist > 0.01) {
      x *= expand;
      z *= expand * 0.86;
    }

    if (hNorm < 0.94) {
      y += flankMask * (n2 - 0.5) * 9.5;
    } else {
      y = mtnHeight / 2 - (1 - hNorm) * 5;
    }
    posAttr.setXYZ(i, x, y, z);

    // Realistic Alpine snow streaking: snow clings to chutes & upper ridges!
    const snowStreak = (n2 - 0.42) * 0.35 + (1 - ridge) * 0.28;
    const snowThreshold = 0.38 - snowStreak * 0.45;
    if (hNorm > 0.72 || (hNorm > snowThreshold && snowStreak > -0.02)) {
      tempCol
        .copy(moonSnow)
        .lerp(blushPeakSnow, Math.max(0, (hNorm - 0.55) * 0.85 + (x / mtnRadius) * 0.2));
    } else if (hNorm > 0.3) {
      const t = THREE.MathUtils.smoothstep(hNorm, 0.3, 0.65);
      tempCol.copy(darkGranite).lerp(slateRock, t * 0.8);
    } else {
      tempCol.copy(deepPine).lerp(darkGranite, THREE.MathUtils.smoothstep(hNorm, 0.15, 0.35));
    }

    vertColors[i * 3] = tempCol.r;
    vertColors[i * 3 + 1] = tempCol.g;
    vertColors[i * 3 + 2] = tempCol.b;
  }

  mtnGeo.setAttribute('color', new THREE.BufferAttribute(vertColors, 3));
  mtnGeo.computeVertexNormals();

  const mtnMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.04,
      flatShading: true,
    }),
  );
  const mountain = new THREE.Mesh(mtnGeo, mtnMat);
  mountain.position.set(0, mtnBaseY + mtnHeight / 2, mtnCenterZ);
  group.add(mountain);

  // Subtle tiny warm distant alpine chalet/village lights nestled on lower mountain slope!
  const vCount = 38;
  const vPos = new Float32Array(vCount * 3);
  for (let i = 0; i < vCount; i++) {
    const vx = (hash2(i, 11) - 0.5) * 34;
    const vy = -2 + hash2(i, 22) * 14;
    const vz = mtnCenterZ + 52 + (hash2(i, 33) - 0.5) * 14;
    vPos[i * 3] = vx;
    vPos[i * 3 + 1] = vy;
    vPos[i * 3 + 2] = vz;
  }
  const vGeo = trackGeo(new THREE.BufferGeometry());
  vGeo.setAttribute('position', new THREE.BufferAttribute(vPos, 3));
  const vMat = trackMat(
    new THREE.PointsMaterial({
      color: '#FFD788',
      size: 1.5,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const villageLights = new THREE.Points(vGeo, vMat);
  group.add(villageLights);

  // Flanking softer ridge silhouettes framing the valley naturally
  const addFlank = (fx: number, fz: number, radius: number, height: number, tint: string) => {
    const fg = trackGeo(new THREE.ConeGeometry(radius, height, 32, 12));
    const fpa = fg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fpa.count; i++) {
      const x = fpa.getX(i);
      const y = fpa.getY(i);
      const z = fpa.getZ(i);
      const hn = (y + height / 2) / height;
      const n = fbm(x * 0.04 + fx, z * 0.04 + fz);
      fpa.setXYZ(
        i,
        x * (1 + Math.sin(hn * Math.PI) * 0.24 * n),
        y + Math.sin(hn * Math.PI) * (n - 0.5) * 6,
        z * 0.85,
      );
    }
    fg.computeVertexNormals();
    const mesh = new THREE.Mesh(
      fg,
      trackMat(
        new THREE.MeshStandardMaterial({
          color: tint,
          roughness: 0.92,
          flatShading: true,
        }),
      ),
    );
    mesh.position.set(fx, mtnBaseY + height / 2 - 4, fz);
    group.add(mesh);
  };
  addFlank(-88, -196, 68, 46, '#233040');
  addFlank(92, -198, 72, 48, '#212E3E');

  // Distant pine treeline silhouetted past the town plaza
  const pineGeo = trackGeo(new THREE.ConeGeometry(1.85, 8.2, 6));
  const pineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#13262A',
      roughness: 0.94,
    }),
  );
  const pineCount = 46;
  const pineInst = new THREE.InstancedMesh(pineGeo, pineMat, pineCount);
  const dummy = new THREE.Object3D();
  const pineCol = new THREE.Color();
  for (let i = 0; i < pineCount; i++) {
    const px = -56 + (i / (pineCount - 1)) * 112 + (hash2(i, 1) - 0.5) * 3.5;
    const pz = -92 - hash2(i, 2) * 38;
    const scale = 0.72 + hash2(i, 3) * 0.95;
    const centerFactor = Math.abs(px) < 12 ? 0.58 : 1.0;
    dummy.position.set(px, -3.5 + 3.2 * scale * centerFactor, pz);
    dummy.scale.set(scale, scale * centerFactor, scale);
    dummy.rotation.y = hash2(i, 4) * Math.PI * 2;
    dummy.updateMatrix();
    pineInst.setMatrixAt(i, dummy.matrix);
    pineCol.set('#162B2B').offsetHSL(0, 0, (hash2(i, 5) - 0.5) * 0.05);
    pineInst.setColorAt(i, pineCol);
  }
  if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true;
  pineInst.computeBoundingSphere();
  group.add(pineInst);

  // ===== GIANT ILLUMINATED CHRISTMAS TREE ON THE SNOWY SUMMIT =====
  const summitY = mtnBaseY + mtnHeight - 1.2;
  const mountainSummitWorldPos = new THREE.Vector3(0, summitY, mtnCenterZ);
  const treeGroup = new THREE.Group();
  treeGroup.position.copy(mountainSummitWorldPos);
  group.add(treeGroup);

  const trunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.95, 1.4, 3.8, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#4B2E1E', roughness: 0.92 })),
  );
  trunk.position.y = 0.8;
  treeGroup.add(trunk);

  const tiers = 7;
  const treeTotalH = 22.5;
  const greenFoliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#174E35',
      emissive: new THREE.Color('#0B2A1A'),
      emissiveIntensity: 0.45,
      roughness: 0.84,
      flatShading: true,
    }),
  );
  const frostTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#DCE9F6',
      roughness: 0.86,
      flatShading: true,
    }),
  );

  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1);
    const radius = THREE.MathUtils.lerp(8.2, 1.9, Math.pow(f, 0.92));
    const h = THREE.MathUtils.lerp(5.4, 3.9, f);
    const y = 3.2 + f * (treeTotalH - 5.2);
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(radius, h, 14, 1)), greenFoliageMat);
    cone.position.y = y;
    cone.rotation.y = t * 0.42;
    treeGroup.add(cone);

    if (t % 2 === 0 || t === tiers - 1) {
      const cap = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(radius * 0.72, h * 0.42, 12, 1)),
        frostTipMat,
      );
      cap.position.y = y + h * 0.28;
      cap.rotation.y = t * 0.42;
      treeGroup.add(cap);
    }
  }

  // Spiraling warm golden & subtle jewel lights on the giant summit tree
  const treeBulbPos: number[] = [];
  const treeBulbCol: number[] = [];
  const treeBulbSize: number[] = [];
  const treeBulbPhase: number[] = [];
  const bulbPalette = [
    new THREE.Color('#FFD95A'),
    new THREE.Color('#FFF2CE'),
    new THREE.Color('#FFBE55'),
    new THREE.Color('#FF4B6E'),
    new THREE.Color('#47C2FF'),
  ];

  const lightCount = 460;
  for (let i = 0; i < lightCount; i++) {
    const u = i / (lightCount - 1);
    const y = 1.8 + u * (treeTotalH - 1.2);
    const rBase = THREE.MathUtils.lerp(8.15, 0.55, Math.pow(u, 0.94)) + 0.28;
    const ang = u * 7.5 * Math.PI * 2;
    const c = i % 3 === 0 ? bulbPalette[0] : bulbPalette[i % bulbPalette.length];
    treeBulbPos.push(Math.cos(ang) * rBase, y, Math.sin(ang) * rBase);
    treeBulbCol.push(c.r, c.g, c.b);
    treeBulbSize.push(i % 5 === 0 ? 1.6 : 1.08);
    treeBulbPhase.push(Math.random() * Math.PI * 2);
  }

  const treeBulbGeo = trackGeo(new THREE.BufferGeometry());
  treeBulbGeo.setAttribute('position', new THREE.Float32BufferAttribute(treeBulbPos, 3));
  treeBulbGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(treeBulbCol, 3));
  treeBulbGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(treeBulbSize, 1));
  treeBulbGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(treeBulbPhase, 1));

  const treeBulbMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uGlow: { value: 0.72 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uGlow;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float twinkle = 0.75 + 0.35 * sin(uTime * 3.4 + aPhase);
          vColor = aColor * (0.9 + twinkle * 0.4);
          vAlpha = uGlow * twinkle;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mvPos.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (520.0 / dist), 3.0, 28.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          float core = exp(-d * d * 24.0);
          float halo = exp(-d * d * 5.2) * 0.75;
          gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.65), (core + halo) * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const treeLights = new THREE.Points(treeBulbGeo, treeBulbMat);
  treeLights.frustumCulled = false;
  treeGroup.add(treeLights);

  const treeGlowLight = new THREE.PointLight('#FFD47A', 24, 68, 1.4);
  treeGlowLight.position.set(0, 10, 4);
  treeGroup.add(treeGlowLight);

  // Rotating 8-pointed golden summit star
  const starY = treeTotalH + 2.0;
  const starGroup = new THREE.Group();
  starGroup.position.set(0, starY, 0);
  treeGroup.add(starGroup);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 3.25 : 1.15;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();

  const starGeo = trackGeo(
    new THREE.ExtrudeGeometry(starShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.25,
      bevelSize: 0.22,
      bevelSegments: 2,
    }),
  );
  starGeo.center();

  const starMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFE680',
      emissive: new THREE.Color('#FFC636'),
      emissiveIntensity: 2.4,
      roughness: 0.18,
      metalness: 0.88,
    }),
  );
  starGroup.add(new THREE.Mesh(starGeo, starMat));

  const glowTex = createGlowSpriteTexture();
  textures.push(glowTex);
  const haloMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#FFE17D',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(16.5, 16.5, 1);
  starGroup.add(haloSprite);

  const starPeakWorldPos = new THREE.Vector3(0, summitY + starY, mtnCenterZ);

  return {
    group,
    starPeakWorldPos,
    mountainSummitWorldPos,
    update: (elapsed: number, treeGlowLevel: number) => {
      starGroup.rotation.y = elapsed * 1.15;
      const pulse = 0.92 + Math.sin(elapsed * 2.8) * 0.12;
      haloSprite.scale.set(16.5 * pulse, 16.5 * pulse, 1);
      haloMat.opacity = (0.68 + 0.3 * treeGlowLevel) * pulse;
      starMat.emissiveIntensity = 1.65 + 1.15 * treeGlowLevel;
      treeBulbMat.uniforms.uTime.value = elapsed;
      treeBulbMat.uniforms.uGlow.value = 0.65 + 0.55 * treeGlowLevel;
      treeGlowLight.intensity = 18 + 24 * treeGlowLevel;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
