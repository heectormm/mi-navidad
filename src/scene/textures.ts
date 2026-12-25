/**
 * Procedural CanvasTextures for the Alpine historic stone-arcade city:
 * - Wet rain-slicked cobblestones (adoquines) with glossy puddle patches
 * - Flagstone arcade paving slabs
 * - Carved warm limestone ashlar blocks for ground-floor portico arches & piers
 * - Weathered plaster stucco bump map
 * - Frost-dusted historic slate/tile pitched roof texture
 * - Soft radial glow & snowflake sprites
 */

import * as THREE from 'three';

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface CobbleTextures {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export function createCobbleTextures(maxAnisotropy: number): CobbleTextures {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;

  // Damp dark mortar
  cCtx.fillStyle = '#1D1B20';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#161616';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#505050'; // damp reflective grout
  rCtx.fillRect(0, 0, size, size);

  const rng = createRng(5521);
  const rows = 20;
  const rowH = size / rows;

  for (let r = 0; r < rows; r++) {
    const cols = 10;
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);

    for (let c = -1; c <= cols; c++) {
      const jitterX = (rng() - 0.5) * 3.5;
      const jitterY = (rng() - 0.5) * 1.8;
      const x = c * colW + offset + jitterX + 2;
      const y = r * rowH + jitterY + 2;
      const w = colW - 4.2;
      const h = rowH - 4.2;

      const base = 76 + Math.floor(rng() * 44);
      const warm = rng();
      const red = Math.min(255, Math.floor(base + (warm > 0.35 ? 16 : -2)));
      const green = Math.min(255, Math.floor(base + (warm > 0.45 ? 8 : -2)));
      const blue = Math.min(255, Math.floor(base + (warm < 0.3 ? 10 : -8)));

      const rad = 5;
      const g = cCtx.createRadialGradient(
        x + w * 0.5,
        y + h * 0.45,
        1.5,
        x + w * 0.5,
        y + h * 0.5,
        Math.max(w, h) * 0.72,
      );
      g.addColorStop(
        0,
        `rgb(${Math.min(255, red + 24)}, ${Math.min(255, green + 19)}, ${Math.min(255, blue + 12)})`,
      );
      g.addColorStop(
        1,
        `rgb(${Math.max(0, red - 22)}, ${Math.max(0, green - 20)}, ${Math.max(0, blue - 18)})`,
      );

      cCtx.fillStyle = g;
      roundRect(cCtx, x, y, w, h, rad);
      cCtx.fill();

      // Domed wet cobble bump
      const bg = bCtx.createRadialGradient(
        x + w * 0.5,
        y + h * 0.5,
        1,
        x + w * 0.5,
        y + h * 0.5,
        Math.max(w, h) * 0.65,
      );
      bg.addColorStop(0, '#f0f0f0');
      bg.addColorStop(0.75, '#a8a8a8');
      bg.addColorStop(1, '#262626');
      bCtx.fillStyle = bg;
      roundRect(bCtx, x, y, w, h, rad);
      bCtx.fill();

      // Wet rain-slicked cobble tops: low roughness (22..72) for golden light sheen!
      const rv = 24 + Math.floor(rng() * 54);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      roundRect(rCtx, x + 1, y + 1, w - 2, h - 2, rad - 1);
      rCtx.fill();
    }
  }

  // Glossy damp puddle patches for authentic reflections
  for (let p = 0; p < 7; p++) {
    const px = rng() * size;
    const py = rng() * size;
    const pr = 38 + rng() * 56;
    const pg = rCtx.createRadialGradient(px, py, 6, px, py, pr);
    pg.addColorStop(0, 'rgba(10,10,10,0.92)');
    pg.addColorStop(1, 'rgba(80,80,80,0)');
    rCtx.fillStyle = pg;
    rCtx.beginPath();
    rCtx.arc(px, py, pr, 0, Math.PI * 2);
    rCtx.fill();
  }

  const configure = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.4, 24);
    tex.anisotropy = maxAnisotropy;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: configure(colorCanvas, true),
    bumpMap: configure(bumpCanvas, false),
    roughnessMap: configure(roughCanvas, false),
  };
}

export function createFlagstoneTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = rCanvas.width = size;
  cCanvas.height = bCanvas.height = rCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  cCtx.fillStyle = '#252225';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, size, size);

  const rng = createRng(8241);
  const rows = 4;
  const cols = 3;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off + 3;
      const y = r * rh + 3;
      const v = 92 + Math.floor(rng() * 34);
      cCtx.fillStyle = `rgb(${v + 12}, ${v + 5}, ${v - 2})`;
      cCtx.fillRect(x, y, cw - 6, rh - 6);

      bCtx.fillStyle = `rgb(${175 + Math.floor(rng() * 45)},185,185)`;
      bCtx.fillRect(x, y, cw - 6, rh - 6);

      const rv = 28 + Math.floor(rng() * 44);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, y, cw - 6, rh - 6);
    }
  }

  const setup = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.5, 22);
    tex.anisotropy = maxAnisotropy;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: setup(cCanvas, true),
    bumpMap: setup(bCanvas, false),
    roughnessMap: setup(rCanvas, false),
  };
}

export function createStoneAshlarTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = size;
  cCanvas.height = bCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#6A5F52';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);

  const rng = createRng(1904);
  const rows = 6;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 3;
    const cw = size / cols;
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off + 2;
      const y = r * rh + 2;
      const v = 138 + Math.floor(rng() * 34);
      cCtx.fillStyle = `rgb(${v + 12}, ${v + 4}, ${v - 8})`;
      cCtx.fillRect(x, y, cw - 4, rh - 4);
      // subtle speckles
      for (let s = 0; s < 14; s++) {
        cCtx.fillStyle =
          rng() > 0.5 ? 'rgba(255,248,230,0.09)' : 'rgba(40,32,24,0.1)';
        cCtx.fillRect(x + rng() * (cw - 6), y + rng() * (rh - 6), 3, 2);
      }
      bCtx.fillStyle = `rgb(${175 + Math.floor(rng() * 40)},180,180)`;
      bCtx.fillRect(x, y, cw - 4, rh - 4);
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.32, 0.32); // tuned for ExtrudeGeometry world-unit UVs
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(0.32, 0.32);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createRoofTileTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = size;
  cCanvas.height = bCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;

  const rng = createRng(9911);
  const cols = 8;
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;

  cCtx.fillStyle = '#3B3436';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      const tone = rng();
      const base = Math.floor(78 + tone * 28);
      // Slate / aged terracotta blend lightly dusted with frost
      const snowDust = rng() > 0.58 ? 0.35 : 0.08;
      const red = Math.floor(base + 14 + snowDust * 110);
      const green = Math.floor(base + 6 + snowDust * 120);
      const blue = Math.floor(base + 4 + snowDust * 135);

      cCtx.fillStyle = `rgb(${Math.min(255, red)},${Math.min(255, green)},${Math.min(255, blue)})`;
      cCtx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
      cCtx.fillStyle = 'rgba(20, 18, 22, 0.45)';
      cCtx.fillRect(x, y + rh - 3, cw, 3);

      const bg = bCtx.createLinearGradient(x, y, x + cw, y);
      bg.addColorStop(0, '#444');
      bg.addColorStop(0.5, '#e8e8e8');
      bg.addColorStop(1, '#444');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x, y, cw, rh - 2);
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createStuccoBumpMap(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const rng = createRng(3319);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 114 + Math.floor(rng() * 48);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.16, 'rgba(255, 250, 230, 0.92)');
  g.addColorStop(0.4, 'rgba(255, 224, 155, 0.4)');
  g.addColorStop(0.7, 'rgba(255, 200, 120, 0.08)');
  g.addColorStop(1.0, 'rgba(255, 190, 100, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftSnowflakeTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.45, 'rgba(235,244,255,0.45)');
  g.addColorStop(1, 'rgba(220,235,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
