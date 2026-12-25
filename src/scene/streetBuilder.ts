/**
 * Builds the historic European Alpine stone-arcade city street inspired by the
 * user's reference photograph:
 * - Wet rain-slicked cobblestone center roadway + flanking flagstone walkways
 * - Real 3D semicircular stone portico arcades (soportales) extruded with arch cutouts
 * - Thick carved stone piers, vaulted recessed walkways, and warm glowing shopfronts
 * - Evergreen pine arch garlands wrapped in warm fairy lights framing shop doorways
 * - 3–4 story historic facades in warm cream, golden ochre, muted blush rose,
 *   sandstone, and soft taupe-stone with snow-dusted cornices & overhanging eaves
 * - Tall shuttered windows, stone corbel balconies with ornate wrought-iron railings
 *   draped with golden fairy-light garlands, and classic warm wall lanterns
 * - Charming far town square (plaza) featuring a tall illuminated Christmas tree
 *   and stone balustrade overlook facing the craggy snowy mountain peak
 */

import * as THREE from 'three';
import {
  createCobbleTextures,
  createFlagstoneTextures,
  createRoofTileTextures,
  createStoneAshlarTextures,
  createStuccoBumpMap,
} from './textures';

interface AlpinePalette {
  wall: string;
  trim: string;
  shutter: string;
  door: string;
}

const ALPINE_PALETTES: AlpinePalette[] = [
  { wall: '#C9B190', trim: '#E6DAC4', shutter: '#5C5447', door: '#4A3122' }, // warm sandstone cream
  { wall: '#BFA07E', trim: '#DDD0B8', shutter: '#695C4C', door: '#3E2B1E' }, // ochre limestone
  { wall: '#B88D82', trim: '#E0CFC2', shutter: '#544642', door: '#3B2822' }, // muted blush rose
  { wall: '#A8A39A', trim: '#DBD5CA', shutter: '#4F5552', door: '#382C26' }, // alpine taupe stone
  { wall: '#C4AA88', trim: '#EAE0CE', shutter: '#4A5B50', door: '#472E1E' }, // golden stucco
];

export interface StreetBuildResult {
  group: THREE.Group;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
  lanternMaterials: THREE.MeshStandardMaterial[];
  updateLights: (elapsed: number, waveProgress: number) => void;
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildColonialStreet(
  maxAnisotropy: number,
  castShadows: boolean,
): StreetBuildResult {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const lanternMaterials: THREE.MeshStandardMaterial[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const cobble = createCobbleTextures(maxAnisotropy);
  trackTex(cobble.map);
  trackTex(cobble.bumpMap);
  trackTex(cobble.roughnessMap);

  const flagstone = createFlagstoneTextures(maxAnisotropy);
  trackTex(flagstone.map);
  trackTex(flagstone.bumpMap);
  trackTex(flagstone.roughnessMap);

  const stoneAshlar = createStoneAshlarTextures(maxAnisotropy);
  trackTex(stoneAshlar.map);
  trackTex(stoneAshlar.bumpMap);

  const roofTex = createRoofTileTextures(maxAnisotropy);
  trackTex(roofTex.map);
  trackTex(roofTex.bumpMap);

  const stuccoBump = createStuccoBumpMap(maxAnisotropy);
  trackTex(stuccoBump);

  // Shared PBR materials
  const stoneArcadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#B8AB98',
      map: stoneAshlar.map,
      bumpMap: stoneAshlar.bumpMap,
      bumpScale: 0.08,
      roughness: 0.82,
      metalness: 0.04,
    }),
  );
  const darkVaultMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#463C32',
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: roofTex.map,
      bumpMap: roofTex.bumpMap,
      bumpScale: 0.14,
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  const snowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E6EFF8',
      roughness: 0.82,
      metalness: 0.02,
    }),
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#191C22',
      roughness: 0.34,
      metalness: 0.86,
    }),
  );
  const woodDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3D281B',
      roughness: 0.74,
      metalness: 0.04,
    }),
  );
  const darkGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#161D2C',
      roughness: 0.1,
      metalness: 0.55,
    }),
  );
  const warmWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFE5B2',
      emissive: new THREE.Color('#FFAA42'),
      emissiveIntensity: 1.55,
      roughness: 0.22,
      metalness: 0.08,
    }),
  );
  const softWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFD796',
      emissive: new THREE.Color('#E88C35'),
      emissiveIntensity: 1.05,
      roughness: 0.24,
      metalness: 0.08,
    }),
  );
  const shopWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF1CE',
      emissive: new THREE.Color('#FFB857'),
      emissiveIntensity: 1.75,
      roughness: 0.18,
      metalness: 0.08,
    }),
  );
  const pineGarlandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#173A26',
      roughness: 0.9,
      metalness: 0.0,
    }),
  );

  // Palette material sets
  const paletteMats = ALPINE_PALETTES.map((p) => ({
    wall: trackMat(
      new THREE.MeshStandardMaterial({
        color: p.wall,
        bumpMap: stuccoBump,
        bumpScale: 0.04,
        roughness: 0.85,
        metalness: 0.02,
      }),
    ),
    trim: trackMat(
      new THREE.MeshStandardMaterial({
        color: p.trim,
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    shutter: trackMat(
      new THREE.MeshStandardMaterial({
        color: p.shutter,
        roughness: 0.68,
        metalness: 0.04,
      }),
    ),
    door: trackMat(
      new THREE.MeshStandardMaterial({
        color: p.door,
        roughness: 0.6,
        metalness: 0.08,
      }),
    ),
  }));

  // ===== WET COBBLESTONE STREET + FLANKING FLAGSTONE WALKWAYS =====
  const streetLength = 98;
  const roadGeo = trackGeo(new THREE.PlaneGeometry(8.2, streetLength, 1, 1));
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: cobble.map,
      bumpMap: cobble.bumpMap,
      bumpScale: 0.12,
      roughnessMap: cobble.roughnessMap,
      roughness: 0.42, // rain-slicked cobbles reflect golden stars & lanterns!
      metalness: 0.22,
    }),
  );
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -19);
  road.receiveShadow = castShadows;
  group.add(road);

  // Flanking flagstone walkways extending beneath the arcades
  const flagMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: flagstone.map,
      bumpMap: flagstone.bumpMap,
      bumpScale: 0.05,
      roughnessMap: flagstone.roughnessMap,
      roughness: 0.36,
      metalness: 0.18,
    }),
  );
  const flagGeo = trackGeo(new THREE.BoxGeometry(4.4, 0.06, streetLength));
  for (const side of [-1, 1]) {
    const fw = new THREE.Mesh(flagGeo, flagMat);
    fw.position.set(side * 6.25, 0.01, -19);
    fw.receiveShadow = castShadows;
    group.add(fw);
  }

  // Glossy dark puddle mirror strips reflecting the golden starlights subtly
  const puddleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#191C26',
      roughness: 0.04,
      metalness: 0.72,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  const puddleSpots = [
    { x: -0.4, z: 12.2, rx: 1.5, rz: 0.9 },
    { x: 0.9, z: 3.4, rx: 1.2, rz: 0.75 },
    { x: -1.1, z: -8.5, rx: 1.4, rz: 0.85 },
    { x: 0.4, z: -21.0, rx: 1.6, rz: 0.95 },
    { x: -0.5, z: -34.5, rx: 1.3, rz: 0.8 },
  ];
  for (const ps of puddleSpots) {
    const pg = trackGeo(new THREE.CircleGeometry(1, 20));
    const pm = new THREE.Mesh(pg, puddleMat);
    pm.rotation.x = -Math.PI / 2;
    pm.scale.set(ps.rx, ps.rz, 1);
    pm.position.set(ps.x, 0.015, ps.z);
    group.add(pm);
  }

  // Fairy light particle positions collected for balconies & arcade evergreen wreaths!
  const fairyPos: number[] = [];
  const fairyCol: number[] = [];
  const fairySize: number[] = [];
  const fairyPhase: number[] = [];
  const fairyBay: number[] = [];
  const cGoldWarm = new THREE.Color('#FFD782');
  const cChampagne = new THREE.Color('#FFF1C7');
  const cAmber = new THREE.Color('#FFB95C');

  const addFairyBulb = (
    x: number,
    y: number,
    z: number,
    bayNorm: number,
    size = 0.16,
  ) => {
    fairyPos.push(x, y, z);
    const pick = Math.random();
    const col = pick < 0.45 ? cGoldWarm : pick < 0.82 ? cChampagne : cAmber;
    fairyCol.push(col.r, col.g, col.b);
    fairySize.push(size);
    fairyPhase.push(Math.random() * Math.PI * 2);
    fairyBay.push(bayNorm);
  };

  // Shared helper geometries for windows, balconies, lanterns
  const winFrameGeo = trackGeo(new THREE.BoxGeometry(1.16, 1.88, 0.14));
  const winPaneGeo = trackGeo(new THREE.PlaneGeometry(0.92, 1.62));
  const shutterGeo = trackGeo(new THREE.BoxGeometry(0.36, 1.82, 0.05));
  const corbelGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.56, 0.86));
  const railPostGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.92, 6));
  const railBarFrontGeo = trackGeo(new THREE.BoxGeometry(2.38, 0.045, 0.045));
  const railBarSideGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.045, 0.92));
  const lanternBracketGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.55));
  const lanternBodyGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.1, 0.34, 6));
  const lanternCapGeo = trackGeo(new THREE.ConeGeometry(0.2, 0.16, 6));
  const pierBaseGeo = trackGeo(new THREE.BoxGeometry(1.06, 0.42, 1.06));
  const pierCapGeo = trackGeo(new THREE.BoxGeometry(1.04, 0.22, 1.04));

  const buildArcadeBuilding = (
    numArches: number,
    archSpan: number,
    upperFloors: number,
    paletteIdx: number,
    side: -1 | 1,
    zCenter: number,
    rng: () => number,
  ) => {
    const bldg = new THREE.Group();
    const pm = paletteMats[paletteIdx];
    const width = numArches * archSpan;
    const arcadeH = 4.35;
    const floorH = 3.25;
    const upperH = upperFloors * floorH;
    const totalH = arcadeH + upperH;
    const depth = 8.4;
    const porticoDepth = 2.65;
    const zNorm = THREE.MathUtils.clamp((26 - zCenter) / 80, 0, 1);

    // 1. REAL 3D STONE ARCADE WALL (ExtrudeGeometry with semicircular arch cutouts!)
    const arcShape = new THREE.Shape();
    arcShape.moveTo(-width / 2, 0);
    arcShape.lineTo(width / 2, 0);
    arcShape.lineTo(width / 2, arcadeH);
    arcShape.lineTo(-width / 2, arcadeH);
    arcShape.closePath();

    const archRadius = archSpan * 0.38;
    const springY = arcadeH - archRadius - 0.58;
    for (let a = 0; a < numArches; a++) {
      const cx = -width / 2 + (a + 0.5) * archSpan;
      const hole = new THREE.Path();
      hole.moveTo(cx - archRadius, 0);
      hole.lineTo(cx - archRadius, springY);
      hole.absarc(cx, springY, archRadius, Math.PI, 0, true);
      hole.lineTo(cx + archRadius, 0);
      hole.closePath();
      arcShape.holes.push(hole);
    }

    const arcadeWallGeo = trackGeo(
      new THREE.ExtrudeGeometry(arcShape, {
        depth: 0.72,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.05,
        bevelSegments: 2,
      }),
    );
    const arcadeWall = new THREE.Mesh(arcadeWallGeo, stoneArcadeMat);
    arcadeWall.position.set(0, 0, -0.72);
    arcadeWall.castShadow = castShadows;
    arcadeWall.receiveShadow = castShadows;
    bldg.add(arcadeWall);

    // Stone plinth bases & impost capitals on every pier between arches
    for (let p = 0; p <= numArches; p++) {
      const px = -width / 2 + p * archSpan;
      if (p > 0 && p < numArches) {
        const pb = new THREE.Mesh(pierBaseGeo, stoneArcadeMat);
        pb.position.set(px, 0.21, -0.36);
        bldg.add(pb);
        const pc = new THREE.Mesh(pierCapGeo, pm.trim);
        pc.position.set(px, springY, -0.36);
        bldg.add(pc);
      }
    }

    // Recessed vaulted portico ceiling + warm glowing shopfronts inside!
    const vaultBackGeo = trackGeo(new THREE.BoxGeometry(width, arcadeH, depth - porticoDepth));
    const vaultBack = new THREE.Mesh(vaultBackGeo, pm.wall);
    vaultBack.position.set(0, arcadeH / 2, -porticoDepth - (depth - porticoDepth) / 2);
    bldg.add(vaultBack);

    const vaultCeilGeo = trackGeo(new THREE.BoxGeometry(width, 0.28, porticoDepth));
    const vaultCeil = new THREE.Mesh(vaultCeilGeo, darkVaultMat);
    vaultCeil.position.set(0, arcadeH - 0.14, -porticoDepth / 2);
    bldg.add(vaultCeil);

    // Shopfront glowing display windows & pine-bough fairy-light arches
    for (let a = 0; a < numArches; a++) {
      const cx = -width / 2 + (a + 0.5) * archSpan;
      const shopLit = rng() > 0.15;
      const swGeo = trackGeo(new THREE.PlaneGeometry(archRadius * 1.45, 2.55));
      const sw = new THREE.Mesh(swGeo, shopLit ? shopWindowMat : darkGlassMat);
      sw.position.set(cx, 1.55, -porticoDepth + 0.08);
      bldg.add(sw);

      // Small dark wood frame around shop window
      const sframe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(archRadius * 1.6, 2.75, 0.08)),
        woodDarkMat,
      );
      sframe.position.set(cx, 1.55, -porticoDepth + 0.03);
      bldg.add(sframe);

      // Evergreen pine garland arch wrapping alternating stone arches with warm fairy lights!
      if (rng() > 0.25) {
        const steps = 16;
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          let gx = 0;
          let gy = 0;
          if (u < 0.25) {
            gx = cx - archRadius - 0.05;
            gy = 0.2 + (u / 0.25) * (springY - 0.2);
          } else if (u > 0.75) {
            gx = cx + archRadius + 0.05;
            gy = springY - ((u - 0.75) / 0.25) * (springY - 0.2);
          } else {
            const ang = Math.PI - ((u - 0.25) / 0.5) * Math.PI;
            gx = cx + Math.cos(ang) * (archRadius + 0.05);
            gy = springY + Math.sin(ang) * (archRadius + 0.05);
          }
          const bush = new THREE.Mesh(
            trackGeo(new THREE.DodecahedronGeometry(0.18, 0)),
            pineGarlandMat,
          );
          bush.position.set(gx, gy, 0.08);
          bldg.add(bush);

          // Convert local point to world position for GPU fairy lights
          const worldX = side * 5.05 + (side === -1 ? 0.14 : -0.14);
          const worldZ = zCenter + (side === -1 ? -gx : gx);
          addFairyBulb(worldX, gy, worldZ, zNorm, 0.18);
          addFairyBulb(
            worldX,
            gy + (rng() - 0.5) * 0.12,
            worldZ + (rng() - 0.5) * 0.14,
            zNorm,
            0.14,
          );
        }
      }
    }

    // 2. UPPER STOREYS (3–4 story European historic plaster facades)
    const upperGeo = trackGeo(new THREE.BoxGeometry(width, upperH, depth));
    const upperBody = new THREE.Mesh(upperGeo, pm.wall);
    upperBody.position.set(0, arcadeH + upperH / 2, -depth / 2);
    upperBody.castShadow = castShadows;
    upperBody.receiveShadow = castShadows;
    bldg.add(upperBody);

    // Classic horizontal cornice ledges between floors & snow-capped upper molding
    const corniceGeo = trackGeo(new THREE.BoxGeometry(width + 0.18, 0.22, 0.34));
    const baseCornice = new THREE.Mesh(corniceGeo, pm.trim);
    baseCornice.position.set(0, arcadeH + 0.08, 0.12);
    bldg.add(baseCornice);

    const topCornice = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 0.24, 0.28, 0.44)),
      pm.trim,
    );
    topCornice.position.set(0, totalH - 0.12, 0.18);
    bldg.add(topCornice);

    // Subtle snow line on top cornice
    const snowCornice = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 0.2, 0.09, 0.32)),
      snowMat,
    );
    snowCornice.position.set(0, totalH + 0.04, 0.22);
    bldg.add(snowCornice);

    // Upper floor tall shuttered windows & ornate stone corbel balconies!
    for (let fl = 0; fl < upperFloors; fl++) {
      const fy = arcadeH + fl * floorH + 1.55;
      for (let a = 0; a < numArches; a++) {
        const wx = -width / 2 + (a + 0.5) * archSpan;
        const isLit = rng() > (fl === 0 ? 0.35 : 0.48);

        const wf = new THREE.Mesh(winFrameGeo, pm.trim);
        wf.position.set(wx, fy, 0.03);
        bldg.add(wf);

        const paneMat = isLit
          ? rng() > 0.45
            ? warmWindowMat
            : softWindowMat
          : darkGlassMat;
        const pane = new THREE.Mesh(winPaneGeo, paneMat);
        pane.position.set(wx, fy, 0.11);
        bldg.add(pane);

        // Wooden cross mullions
        const vBar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.05, 1.62, 0.03)),
          woodDarkMat,
        );
        vBar.position.set(wx, fy, 0.12);
        bldg.add(vBar);
        const hBar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.92, 0.05, 0.03)),
          woodDarkMat,
        );
        hBar.position.set(wx, fy + 0.2, 0.12);
        bldg.add(hBar);

        // Shutters flanking each tall Alpine window
        for (const sx of [-1, 1]) {
          const sh = new THREE.Mesh(shutterGeo, pm.shutter);
          sh.position.set(wx + sx * 0.72, fy, 0.07);
          bldg.add(sh);
        }

        // Stone balcony with wrought-iron railings & golden fairy-light garlands!
        const hasBalcony = fl === 0 || (fl === 1 && a % 2 === 0 && rng() > 0.35);
        if (hasBalcony) {
          const balcY = arcadeH + fl * floorH + 0.18;
          const balcGrp = new THREE.Group();
          balcGrp.position.set(wx, balcY, 0.48);

          const slab = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(2.42, 0.18, 0.98)),
            pm.trim,
          );
          slab.castShadow = castShadows;
          balcGrp.add(slab);

          // Snow pillow along slab rim
          const sRim = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(2.38, 0.08, 0.26)),
            snowMat,
          );
          sRim.position.set(0, 0.12, 0.36);
          balcGrp.add(sRim);

          for (const cx of [-0.82, 0.82]) {
            const corb = new THREE.Mesh(corbelGeo, stoneArcadeMat);
            corb.position.set(cx, -0.32, -0.05);
            balcGrp.add(corb);
          }

          // Ornate wrought-iron balcony railing
          const frontTop = new THREE.Mesh(railBarFrontGeo, ironMat);
          frontTop.position.set(0, 0.98, 0.45);
          balcGrp.add(frontTop);
          const frontBot = new THREE.Mesh(railBarFrontGeo, ironMat);
          frontBot.position.set(0, 0.14, 0.45);
          balcGrp.add(frontBot);

          for (let r = -6; r <= 6; r++) {
            const post = new THREE.Mesh(railPostGeo, ironMat);
            post.position.set(r * 0.19, 0.54, 0.45);
            balcGrp.add(post);
          }
          for (const sx of [-1, 1]) {
            const sTop = new THREE.Mesh(railBarSideGeo, ironMat);
            sTop.position.set(sx * 1.18, 0.98, 0);
            balcGrp.add(sTop);
          }
          bldg.add(balcGrp);

          // Lush cascading golden fairy-light garland along first-floor stone balconies!
          if (fl === 0) {
            const gCount = 26;
            for (let g = 0; g < gCount; g++) {
              const f = g / (gCount - 1);
              const localX = wx - 1.18 + f * 2.36;
              const worldX = side * (5.05 - 0.96);
              const worldZ = zCenter + (side === -1 ? -localX : localX);
              const drop = Math.sin(f * Math.PI * 3) * 0.16;
              addFairyBulb(worldX, balcY + 0.85 - Math.abs(drop), worldZ, zNorm, 0.2);
              addFairyBulb(
                worldX + (rng() - 0.5) * 0.08,
                balcY + 0.45 - Math.random() * 0.55,
                worldZ + (rng() - 0.5) * 0.08,
                zNorm,
                0.15,
              );
            }
          }
        }
      }

      // Continuous golden swag along the arcade cornice ledge (matches photo beautifully!)
      if (fl === 0) {
        const swagCount = numArches * 14;
        for (let i = 0; i < swagCount; i++) {
          const f = i / (swagCount - 1);
          const localX = -width / 2 + f * width;
          const worldX = side * 4.86;
          const worldZ = zCenter + (side === -1 ? -localX : localX);
          const sag = Math.abs(Math.sin(f * numArches * Math.PI)) * 0.35;
          addFairyBulb(worldX, arcadeH + 0.15 - sag, worldZ, zNorm, 0.19);
        }
      }
    }

    // 3. PITCHED SNOW-DUSTED SLATE/TILE ROOF with deep overhanging eaves
    const roofSlopeGeo = trackGeo(new THREE.BoxGeometry(width + 0.2, 0.24, 5.4));
    const frontRoof = new THREE.Mesh(roofSlopeGeo, roofMat);
    frontRoof.rotation.x = 0.42;
    frontRoof.position.set(0, totalH + 0.95, -1.55);
    bldg.add(frontRoof);

    const snowRoofStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 0.18, 0.1, 4.9)),
      snowMat,
    );
    snowRoofStrip.rotation.x = 0.42;
    snowRoofStrip.position.set(0, totalH + 1.07, -1.58);
    bldg.add(snowRoofStrip);

    // 4. Classic wall-mounted warm lantern between upper windows
    const lMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFF1CE',
        emissive: new THREE.Color('#FFA93D'),
        emissiveIntensity: 2.35,
        roughness: 0.18,
      }),
    );
    lanternMaterials.push(lMat);

    const lg = new THREE.Group();
    lg.position.set(0, arcadeH + 0.65, 0.08);
    const arm = new THREE.Mesh(lanternBracketGeo, ironMat);
    arm.position.set(0, 0.24, 0.28);
    lg.add(arm);
    const lb = new THREE.Mesh(lanternBodyGeo, lMat);
    lb.position.set(0, 0.0, 0.56);
    lg.add(lb);
    const lc = new THREE.Mesh(lanternCapGeo, ironMat);
    lc.position.set(0, 0.25, 0.56);
    lg.add(lc);
    bldg.add(lg);

    // Seat flush along the flagstone walkway edges
    bldg.position.set(side * 5.05, 0.04, zCenter);
    bldg.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    group.add(bldg);
  };

  // Populate BOTH sides of the historic Alpine street from z = +26 down to z = -49
  for (const side of [-1, 1] as const) {
    const rng = createRng(side === -1 ? 3021 : 7049);
    let zCursor = 27;
    let idx = side === -1 ? 0 : 2;
    while (zCursor > -49) {
      const numArches = rng() > 0.45 ? 3 : 2;
      const archSpan = 3.55 + rng() * 0.4;
      const width = numArches * archSpan;
      const upperFloors = rng() > 0.45 ? 3 : 2;
      const zCenter = zCursor - width / 2;
      buildArcadeBuilding(
        numArches,
        archSpan,
        upperFloors,
        idx % ALPINE_PALETTES.length,
        side,
        zCenter,
        rng,
      );
      zCursor -= width;
      idx += 1;
    }
  }

  // ===== CHARMING FAR TOWN SQUARE (PLAZA) & LEFT-SIDE TOWN CHRISTMAS TREE =====
  const plazaGeo = trackGeo(new THREE.BoxGeometry(20, 0.14, 18));
  const plaza = new THREE.Mesh(plazaGeo, flagMat);
  plaza.position.set(0, 0.0, -58);
  plaza.receiveShadow = castShadows;
  group.add(plaza);

  // Low historic stone parapet overlook framing the valley & snowy Alpine peak
  const paraBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(20, 0.42, 0.56)),
    stoneArcadeMat,
  );
  paraBase.position.set(0, 0.25, -67.0);
  group.add(paraBase);

  const paraTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(20.2, 0.16, 0.72)),
    paletteMats[0].trim,
  );
  paraTop.position.set(0, 1.15, -67.0);
  group.add(paraTop);

  const paraSnow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(20.0, 0.07, 0.64)),
    snowMat,
  );
  paraSnow.position.set(0, 1.26, -67.0);
  group.add(paraSnow);

  const balusterGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 0.64, 8));
  const pierGeo = trackGeo(new THREE.BoxGeometry(0.68, 1.2, 0.68));
  for (let bx = -9.4; bx <= 9.4; bx += 0.55) {
    if (Math.abs(bx % 4.4) < 0.28) {
      const pier = new THREE.Mesh(pierGeo, stoneArcadeMat);
      pier.position.set(bx, 0.64, -67.0);
      group.add(pier);
      const lm = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFF1CE',
          emissive: new THREE.Color('#FFB142'),
          emissiveIntensity: 2.0,
          roughness: 0.18,
        }),
      );
      lanternMaterials.push(lm);
      const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 12, 10)), lm);
      orb.position.set(bx, 1.54, -67.0);
      group.add(orb);
    } else {
      const bal = new THREE.Mesh(balusterGeo, paletteMats[0].trim);
      bal.position.set(bx, 0.76, -67.0);
      group.add(bal);
    }
  }

  // Tall glowing town-square Christmas tree tucked warmly on the left edge (matches reference!)
  const plazaTree = new THREE.Group();
  plazaTree.position.set(-4.65, 0.08, -51.5);
  const pTrunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 1.4, 8)),
    woodDarkMat,
  );
  pTrunk.position.y = 0.7;
  plazaTree.add(pTrunk);

  const pFoliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#17442B',
      roughness: 0.88,
      flatShading: true,
    }),
  );
  for (let t = 0; t < 6; t++) {
    const f = t / 5;
    const rad = THREE.MathUtils.lerp(2.35, 0.55, f);
    const th = THREE.MathUtils.lerp(2.4, 1.7, f);
    const ty = 1.6 + f * 7.2;
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(rad, th, 10)), pFoliageMat);
    cone.position.y = ty;
    cone.rotation.y = t * 0.5;
    plazaTree.add(cone);
  }
  // Golden fairy lights spiraling up the town-square tree
  for (let i = 0; i < 165; i++) {
    const u = i / 164;
    const ly = 0.9 + u * 8.6;
    const r = THREE.MathUtils.lerp(2.35, 0.16, Math.pow(u, 0.9)) + 0.1;
    const a = u * 6.5 * Math.PI * 2;
    addFairyBulb(
      plazaTree.position.x + Math.cos(a) * r,
      ly,
      plazaTree.position.z + Math.sin(a) * r,
      0.92,
      i % 6 === 0 ? 0.28 : 0.18,
    );
  }
  group.add(plazaTree);

  // Build single GPU Points draw call for all balcony, arcade, and plaza-tree fairy lights
  const fairyGeo = trackGeo(new THREE.BufferGeometry());
  fairyGeo.setAttribute('position', new THREE.Float32BufferAttribute(fairyPos, 3));
  fairyGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(fairyCol, 3));
  fairyGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(fairySize, 1));
  fairyGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(fairyPhase, 1));
  fairyGeo.setAttribute('aBayIndex', new THREE.Float32BufferAttribute(fairyBay, 1));

  const fairyMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWave: { value: 0 },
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
          float lit = smoothstep(aBayIndex - 0.14, aBayIndex + 0.06, uWave * 1.18 - 0.04);
          float idleGlow = 0.24 + 0.06 * sin(uTime * 1.6 + aPhase);
          float active = 0.85 + 0.2 * sin(uTime * 3.1 + aPhase * 1.4);
          vColor = mix(vec3(0.9, 0.82, 0.68), aColor, mix(0.45, 1.0, lit));
          vIntensity = mix(idleGlow, 1.05 * active, lit);

          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mvPos.z);
          gl_PointSize = clamp(aSize * mix(0.85, 1.35, lit) * uPixelRatio * (340.0 / dist), 1.8, 30.0);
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
          float halo = exp(-d * d * 6.0) * 0.68;
          vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.72);
          gl_FragColor = vec4(col, clamp((core + halo) * vIntensity, 0.0, 1.0));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const fairyPoints = new THREE.Points(fairyGeo, fairyMat);
  fairyPoints.frustumCulled = false;
  group.add(fairyPoints);

  return {
    group,
    disposables: { geometries, materials, textures },
    lanternMaterials,
    updateLights: (elapsed: number, waveProgress: number) => {
      fairyMat.uniforms.uTime.value = elapsed;
      fairyMat.uniforms.uWave.value = waveProgress;
    },
  };
}
