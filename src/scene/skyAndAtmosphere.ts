/**
 * Alpine starry night sky dome with delicate shimmering emerald-teal Aurora
 * Borealis ribbons above the snowy mountain peak, crisp twinkling stars,
 * subtle crescent moon, and soft drifting winter snow.
 */

import * as THREE from 'three';
import { createSoftSnowflakeTexture } from './textures';

export interface SkyAtmosphereResult {
  group: THREE.Group;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

export function buildSkyAndAtmosphere(): SkyAtmosphereResult {
  const group = new THREE.Group();

  const skyGeo = new THREE.SphereGeometry(420, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color('#070C1E') },
      uMidSky: { value: new THREE.Color('#131E3B') },
      uHorizon: { value: new THREE.Color('#273152') },
      uAuroraGreen: { value: new THREE.Color('#39E09E') },
      uAuroraTeal: { value: new THREE.Color('#27B2B8') },
      uAuroraViolet: { value: new THREE.Color('#5A68C8') },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uAuroraGreen;
      uniform vec3 uAuroraTeal;
      uniform vec3 uAuroraViolet;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.15, 1.0);

        // Deep starry Alpine twilight sky
        vec3 col = mix(uHorizon, uMidSky, smoothstep(-0.02, 0.25, h));
        col = mix(col, uZenith, smoothstep(0.22, 0.85, h));

        // Gentle soft twilight glow behind the mountain ridge
        float northMask = smoothstep(-0.1, 0.72, -dir.z);
        float horizGlow = exp(-max(0.0, h) * 7.2) * northMask;
        col += vec3(0.22, 0.18, 0.26) * horizGlow * 0.45;

        // Delicate dancing Aurora Borealis curtains high over the snowy peak
        float elevMask = smoothstep(0.11, 0.28, h) * (1.0 - smoothstep(0.42, 0.72, h));
        float ribbon1 = sin(dir.x * 7.5 + sin(uTime * 0.22 + h * 5.0) * 1.4 + uTime * 0.12);
        float ribbon2 = sin(dir.x * 13.0 - uTime * 0.18 + h * 6.5);
        float curtain = smoothstep(0.18, 0.92, ribbon1 * 0.5 + 0.5) * 0.65
                      + smoothstep(0.35, 0.98, ribbon2 * 0.5 + 0.5) * 0.35;
        float centerSpread = exp(-pow(dir.x * 2.2, 2.0));
        float aurora = curtain * elevMask * northMask * (0.42 + 0.58 * centerSpread);

        // Vertical rays shimmering gently
        float rays = 0.72 + 0.28 * sin(dir.x * 38.0 + uTime * 0.6);
        aurora *= rays;

        vec3 auroraCol = mix(uAuroraGreen, uAuroraTeal, smoothstep(0.22, 0.44, h));
        auroraCol = mix(auroraCol, uAuroraViolet, smoothstep(0.42, 0.62, h) * 0.5);
        col += auroraCol * aurora * 0.36;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // Crisp twinkling starfield across the Alpine night sky
  const starCount = 620;
  const starPos = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);
  const starColors = new Float32Array(starCount * 3);

  const cWarm = new THREE.Color('#FFF0D4');
  const cCool = new THREE.Color('#CFE4FF');
  const cPure = new THREE.Color('#FFFFFF');
  const tmpC = new THREE.Color();

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const elev = 0.14 + Math.pow(Math.random(), 0.75) * 1.18;
    const r = 365;
    starPos[i * 3] = r * Math.cos(elev) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.sin(elev);
    starPos[i * 3 + 2] = r * Math.cos(elev) * Math.sin(theta);

    starSizes[i] = 0.9 + Math.pow(Math.random(), 3) * 2.8;
    starPhases[i] = Math.random() * Math.PI * 2;
    const p = Math.random();
    tmpC.copy(p < 0.25 ? cWarm : p < 0.6 ? cCool : cPure);
    starColors[i * 3] = tmpC.r;
    starColors[i * 3 + 1] = tmpC.g;
    starColors[i * 3 + 2] = tmpC.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vColor = aColor;
        vTwinkle = 0.52 + 0.48 * sin(uTime * 1.9 + aPhase);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * 1.9, 1.2, 7.2);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float glow = exp(-d * d * 17.0);
        gl_FragColor = vec4(vColor, glow * vTwinkle);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // Subtle crescent moon high to the upper-right
  const moonGroup = new THREE.Group();
  moonGroup.position.set(116, 122, -278);
  const moonGeo = new THREE.SphereGeometry(7.8, 24, 24);
  const moonMat = new THREE.MeshBasicMaterial({ color: '#FFF6E2', fog: false });
  moonGroup.add(new THREE.Mesh(moonGeo, moonMat));
  const shadowGeo = new THREE.SphereGeometry(7.65, 24, 24);
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#0B1228', fog: false });
  const sm = new THREE.Mesh(shadowGeo, shadowMat);
  sm.position.set(-2.7, 1.7, 1.6);
  moonGroup.add(sm);
  group.add(moonGroup);

  // Soft winter snowflakes drifting delicately past the warm street lights
  const flakeCount = 380;
  const flakePos = new Float32Array(flakeCount * 3);
  const flakeDrift = new Float32Array(flakeCount);
  const flakeSpeed = new Float32Array(flakeCount);
  for (let i = 0; i < flakeCount; i++) {
    flakePos[i * 3] = (Math.random() - 0.5) * 40;
    flakePos[i * 3 + 1] = Math.random() * 24;
    flakePos[i * 3 + 2] = 28 - Math.random() * 115;
    flakeDrift[i] = Math.random() * Math.PI * 2;
    flakeSpeed[i] = 0.72 + Math.random() * 1.15;
  }

  const flakeGeo = new THREE.BufferGeometry();
  flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
  const flakeTex = createSoftSnowflakeTexture();
  const flakeMat = new THREE.PointsMaterial({
    map: flakeTex,
    color: '#F5F9FF',
    size: 0.25,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const flakes = new THREE.Points(flakeGeo, flakeMat);
  flakes.frustumCulled = false;
  group.add(flakes);

  return {
    group,
    update: (elapsed: number, dt: number) => {
      skyMat.uniforms.uTime.value = elapsed;
      starMat.uniforms.uTime.value = elapsed;

      const attr = flakeGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < flakeCount; i++) {
        let x = attr.getX(i);
        let y = attr.getY(i);
        const z = attr.getZ(i);
        y -= flakeSpeed[i] * dt * 1.05;
        x += Math.sin(elapsed * 0.8 + flakeDrift[i]) * dt * 0.36;
        if (y < 0.2) {
          y = 22 + Math.random() * 4;
          x = (Math.random() - 0.5) * 38;
        }
        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
    },
    dispose: () => {
      skyGeo.dispose();
      skyMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      moonGeo.dispose();
      moonMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      flakeGeo.dispose();
      flakeMat.dispose();
      flakeTex.dispose();
    },
  };
}
