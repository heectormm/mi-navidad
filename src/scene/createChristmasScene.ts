/**
 * Master Three.js controller orchestrating the colonial Christmas street walk:
 * - Modern WebGL2 renderer with software-WebGL guard and ACESFilmic tone mapping
 * - RoomEnvironment PMREM reflections + balanced dusk warm/cool lighting rig
 * - Cascading Gothic light ignition wave + smooth 11.5s camera walk choreography
 * - Auto firework show on arrival + interactive click/tap-anywhere-in-sky launching
 * - Full resource disposal and WebGL context loss safety
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildChristmasLightsVault } from './christmasLights';
import { buildFireworksSystem } from './fireworks';
import { buildMountainAndTree } from './mountainScene';
import { buildSkyAndAtmosphere } from './skyAndAtmosphere';
import { buildColonialStreet } from './streetBuilder';

export type ExperiencePhase = 'intro' | 'walking' | 'arrived';

export interface SceneCallbacks {
  onPhaseChange: (phase: ExperiencePhase) => void;
  onProgress: (progress: number) => void;
  onFireworkLaunchSound?: () => void;
  onFireworkBurstSound?: (power: number) => void;
  onContextLost?: () => void;
}

export interface ChristmasSceneController {
  startWalk: () => void;
  replayWalk: () => void;
  launchFireworkAtClientPoint: (clientX: number, clientY: number) => boolean;
  setPointerParallax: (normX: number, normY: number) => void;
  dispose: () => void;
}

const WALK_DURATION_SEC = 11.4;
const START_Z = 18.2;
const END_Z = -56.2;

// Pre-allocated math helpers to keep the render loop GC-free
const _targetPos = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _ndc = new THREE.Vector3();
const _hitPoint = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function createChristmasScene(
  container: HTMLDivElement,
  callbacks: SceneCallbacks,
): ChristmasSceneController {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(1, container.clientWidth);
  const height = Math.max(1, container.clientHeight);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const maxAnisotropy = Math.min(
    8,
    renderer.capabilities.getMaxAnisotropy?.() || 1,
  );

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0E162B');
  scene.fog = new THREE.FogExp2('#161F38', 0.0036);

  // Subtle procedural PMREM reflections so wet cobbles, puddles, brass & wrought iron shine
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.32;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(56, width / height, 0.25, 650);
  camera.position.set(0, 2.55, START_Z);
  camera.lookAt(0, 6.2, -95);

  // Balanced starry night cool fill + warm golden cobblestone reflections
  const hemiLight = new THREE.HemisphereLight('#5C7CC0', '#634125', 0.92);
  scene.add(hemiLight);

  // Cool moonlit rim light grazing snow-streaked Alpine peak & rooftops
  const duskSunKey = new THREE.DirectionalLight('#B8CCF2', 1.28);
  duskSunKey.position.set(-28, 42, -110);
  duskSunKey.castShadow = !isSoftwareGl;
  if (duskSunKey.castShadow) {
    duskSunKey.shadow.mapSize.set(1024, 1024);
    duskSunKey.shadow.camera.near = 10;
    duskSunKey.shadow.camera.far = 220;
    duskSunKey.shadow.camera.left = -40;
    duskSunKey.shadow.camera.right = 40;
    duskSunKey.shadow.camera.top = 40;
    duskSunKey.shadow.camera.bottom = -40;
    duskSunKey.shadow.bias = -0.0005;
    duskSunKey.shadow.normalBias = 0.02;
  }
  scene.add(duskSunKey);

  // Soft warm street ambiance fill
  const fillLight = new THREE.DirectionalLight('#EBC592', 0.62);
  fillLight.position.set(16, 20, 48);
  scene.add(fillLight);

  // Rich warm golden pooled street lights activated with the starlight canopy wave
  const streetPointLights: { light: THREE.PointLight; normZ: number; baseHex: number }[] = [];
  const lightPositionsZ = [14, -2, -18, -34, -50];
  const lightColors = [0xffcb72, 0xffbe62, 0xffd280, 0xffb858, 0xffcc70];
  lightPositionsZ.forEach((lz, i) => {
    const pl = new THREE.PointLight(lightColors[i], 4.8, 36, 1.5);
    pl.position.set(0, 5.2, lz);
    scene.add(pl);
    streetPointLights.push({
      light: pl,
      normZ: i / (lightPositionsZ.length - 1),
      baseHex: lightColors[i],
    });
  });

  // Build modular 3D worlds
  const sky = buildSkyAndAtmosphere();
  scene.add(sky.group);

  const street = buildColonialStreet(maxAnisotropy, !isSoftwareGl);
  scene.add(street.group);

  const lightsVault = buildChristmasLightsVault();
  scene.add(lightsVault.group);

  const mountainScene = buildMountainAndTree();
  scene.add(mountainScene.group);

  const fireworks = buildFireworksSystem({
    onLaunch: () => callbacks.onFireworkLaunchSound?.(),
    onBurst: (power) => callbacks.onFireworkBurstSound?.(power),
  });
  scene.add(fireworks.group);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Experience state
  let phase: ExperiencePhase = 'intro';
  let walkElapsed = 0;
  let waveProgress = 0; // 0 = softly dimmed dusk, 1 = full radiant Gothic tunnel
  let targetWave = 0;
  let autoFireworkTimer = 0;
  let arrivedElapsed = 0;
  let pointerX = 0;
  let pointerY = 0;
  let smoothLookX = 0;
  let smoothLookY = 0;
  let lastProgressReported = -1;

  const setPhase = (next: ExperiencePhase) => {
    if (phase === next) return;
    phase = next;
    callbacks.onPhaseChange(next);
  };

  const triggerArrivalVolley = () => {
    // Celebratory initial trio of colorful fireworks blooming above the snowy mountain!
    fireworks.launchTo(new THREE.Vector3(-28, 76, -178), 0);
    window.setTimeout(() => {
      if (!disposed) fireworks.launchTo(new THREE.Vector3(24, 82, -182), 1);
    }, 280);
    window.setTimeout(() => {
      if (!disposed) fireworks.launchTo(new THREE.Vector3(2, 92, -186), 2);
    }, 620);
    autoFireworkTimer = 1.65;
  };

  const startWalk = () => {
    walkElapsed = 0;
    arrivedElapsed = 0;
    targetWave = 1.0;
    lastProgressReported = 0;
    callbacks.onProgress(0);
    setPhase('walking');
  };

  const replayWalk = () => {
    camera.position.set(0, 2.75, START_Z);
    walkElapsed = 0;
    arrivedElapsed = 0;
    waveProgress = 0.08;
    targetWave = 1.0;
    lastProgressReported = 0;
    callbacks.onProgress(0);
    setPhase('walking');
  };

  const launchFireworkAtClientPoint = (
    clientX: number,
    clientY: number,
  ): boolean => {
    const rect = renderer.domElement.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;
    // Allow launching fireworks when clicking/tapping the sky (upper ~68% of viewport)
    if (relY > 0.68 || relY < 0 || relX < 0 || relX > 1) return false;

    _ndc.set(relX * 2 - 1, -(relY * 2 - 1), 0.5);
    _ndc.unproject(camera);
    _rayOrigin.copy(camera.position);
    _rayDir.copy(_ndc).sub(_rayOrigin).normalize();

    // Intersect with distant vertical sky plane above/behind the mountain (z = -176)
    const planeZ = -176;
    if (Math.abs(_rayDir.z) < 0.001) return false;
    const t = (planeZ - _rayOrigin.z) / _rayDir.z;
    if (t <= 0) return false;

    _hitPoint.copy(_rayOrigin).addScaledVector(_rayDir, t);
    _hitPoint.x = THREE.MathUtils.clamp(_hitPoint.x, -95, 95);
    _hitPoint.y = THREE.MathUtils.clamp(_hitPoint.y, 38, 128);
    _hitPoint.z = planeZ + (Math.random() - 0.5) * 14;

    fireworks.launchTo(_hitPoint);
    return true;
  };

  const setPointerParallax = (normX: number, normY: number) => {
    pointerX = THREE.MathUtils.clamp(normX, -1, 1);
    pointerY = THREE.MathUtils.clamp(normY, -1, 1);
  };

  // Resize handling
  const onResize = () => {
    const nw = Math.max(1, container.clientWidth);
    const nh = Math.max(1, container.clientHeight);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };
  window.addEventListener('resize', onResize);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  // Smooth loop pacing with software-WebGL guard
  let frameId = 0;
  let disposed = false;
  let lastTime = performance.now();
  let totalElapsed = 0;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  };

  const easeInOutCubic = (x: number): number =>
    x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

  const tick = () => {
    if (disposed) return;

    const now = performance.now();
    const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    totalElapsed += dt;

    // Smooth cascading wave illumination for arches & street point lights
    const waveSpeed = targetWave > waveProgress ? 0.55 : 1.5;
    waveProgress = THREE.MathUtils.lerp(
      waveProgress,
      targetWave,
      Math.min(1, dt * waveSpeed),
    );
    if (targetWave === 1 && waveProgress > 0.992) waveProgress = 1;

    // Smooth pointer parallax
    smoothLookX = THREE.MathUtils.damp(smoothLookX, pointerX, 3.2, dt);
    smoothLookY = THREE.MathUtils.damp(smoothLookY, pointerY, 3.2, dt);

    // Update camera choreography based on phase
    if (phase === 'intro') {
      const swayX = Math.sin(totalElapsed * 0.42) * 0.45 + smoothLookX * 1.1;
      const swayY = 2.75 + Math.sin(totalElapsed * 0.55) * 0.1 + smoothLookY * 0.55;
      camera.position.set(swayX, swayY, START_Z);
      _targetPos.set(smoothLookX * 6, 6.2 + smoothLookY * 4, -95);
      camera.lookAt(_targetPos);
    } else if (phase === 'walking') {
      walkElapsed += dt;
      const rawT = Math.min(1, walkElapsed / WALK_DURATION_SEC);
      const easedT = easeInOutCubic(rawT);

      const camZ = THREE.MathUtils.lerp(START_Z, END_Z, easedT);
      // Gentle lifelike walking bob that settles smoothly on arrival
      const bobFade = Math.sin(rawT * Math.PI);
      const walkBobY = Math.sin(walkElapsed * 4.4) * 0.085 * bobFade;
      const walkSwayX = Math.sin(walkElapsed * 2.2) * 0.18 * bobFade;
      const baseCamY = THREE.MathUtils.lerp(2.75, 3.6, easedT);

      camera.position.set(
        walkSwayX + smoothLookX * 0.85,
        baseCamY + walkBobY,
        camZ,
      );

      // Look progressively higher as we step out of the tunnel so mountain, tree & sky reveal!
      const lookY = THREE.MathUtils.lerp(
        6.5,
        45.5,
        Math.pow(rawT, 1.85),
      );
      _targetPos.set(
        smoothLookX * 12,
        lookY + smoothLookY * 6,
        -178,
      );
      camera.lookAt(_targetPos);

      if (Math.abs(rawT - lastProgressReported) > 0.008 || rawT === 1) {
        lastProgressReported = rawT;
        callbacks.onProgress(rawT);
      }

      if (rawT >= 1) {
        setPhase('arrived');
        triggerArrivalVolley();
      }
    } else {
      // Arrived at scenic overlook: serene breathing gaze toward snowy peak, tree & fireworks
      arrivedElapsed += dt;
      const driftX = Math.sin(totalElapsed * 0.25) * 0.65 + smoothLookX * 1.4;
      const driftY = 3.6 + Math.sin(totalElapsed * 0.35) * 0.12;
      camera.position.set(driftX, driftY, END_Z);
      _targetPos.set(
        smoothLookX * 20,
        46.5 + Math.sin(totalElapsed * 0.2) * 1.2 - smoothLookY * 6,
        -178,
      );
      camera.lookAt(_targetPos);

      autoFireworkTimer -= dt;
      if (autoFireworkTimer <= 0) {
        fireworks.launchRandomOverMountain();
        // Occasional double festive launch
        if (Math.random() < 0.35) {
          window.setTimeout(() => {
            if (!disposed) fireworks.launchRandomOverMountain();
          }, 340);
        }
        autoFireworkTimer = arrivedElapsed < 8 ? 1.55 : 2.35 + Math.random() * 1.1;
      }
    }

    // Animate street point light glow matching the ignition wave
    streetPointLights.forEach((sp) => {
      const lit = THREE.MathUtils.smoothstep(
        waveProgress * 1.18,
        sp.normZ - 0.1,
        sp.normZ + 0.12,
      );
      sp.light.intensity = THREE.MathUtils.lerp(8.0, 38.0, lit);
    });

    // Update lanterns subtly brighter once lights ignite
    for (let i = 0; i < street.lanternMaterials.length; i++) {
      street.lanternMaterials[i].emissiveIntensity =
        1.85 + 0.9 * waveProgress + 0.16 * Math.sin(totalElapsed * 3.1 + i);
    }

    // Advance sub-systems
    sky.update(totalElapsed, dt);
    street.updateLights(totalElapsed, waveProgress);
    lightsVault.update(totalElapsed, waveProgress);
    mountainScene.update(totalElapsed, waveProgress);
    fireworks.update(dt);

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  if (isSoftwareGl) {
    afterDraw(tick);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  return {
    startWalk,
    replayWalk,
    launchFireworkAtClientPoint,
    setPointerParallax,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      sky.dispose();
      lightsVault.dispose();
      mountainScene.dispose();
      fireworks.dispose();
      street.disposables.geometries.forEach((g) => g.dispose());
      street.disposables.materials.forEach((m) => m.dispose());
      street.disposables.textures.forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
