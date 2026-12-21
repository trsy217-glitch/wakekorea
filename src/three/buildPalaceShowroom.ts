import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { LangCode, PRODUCTS, UI_TEXT } from '../data/content';
import {
  createCofferedCeilingTex,
  createPalaceMarbleFloorTex,
  createPlaqueTex,
  createSoftGlowTex,
  createWakeMonitorTex,
  createWhiteMarbleTex,
  createWindowSunPatchTex,
  createWineCabinetTex,
  createWingBannerTex,
} from './procTextures';

export interface ShowroomDisplaySlot {
  productId: string;
  wing: 'health' | 'beauty';
  kind: 'left' | 'right' | 'center';
  x: number;
  z: number;
  rotY: number;
  camX: number;
  camZ: number;
  camYaw: number;
  modelScale: number;
}

// 7 Real 3D Showroom Slots matching the exact architectural layout of the reference palace boutique:
// - LEFT WALL (건강식품관, 3 open mahogany consoles under the 3 arched floral paintings)
// - CENTER ROUND HERO PEDESTAL (signature WAKE WAVE FIT, open top, NO glass dome)
// - RIGHT WALL (뷰티관 WAYXEL, 3 open mahogany consoles under the 3 tall arched sunlit windows)
export const SHOWROOM_SLOTS: ShowroomDisplaySlot[] = [
  // Left Wing — 건강식품관
  { productId: 'blackzyme', wing: 'health', kind: 'left', x: -6.42, z: 2.2, rotY: Math.PI / 2, camX: -3.7, camZ: 2.2, camYaw: Math.PI / 2, modelScale: 0.72 },
  { productId: 'cleanzyme', wing: 'health', kind: 'left', x: -6.42, z: -2.0, rotY: Math.PI / 2, camX: -3.7, camZ: -2.0, camYaw: Math.PI / 2, modelScale: 0.68 },
  { productId: 'A00115', wing: 'health', kind: 'left', x: -6.42, z: -6.2, rotY: Math.PI / 2, camX: -3.7, camZ: -6.2, camYaw: Math.PI / 2, modelScale: 0.7 },

  // Center Round Hero Pedestal — WAKE Signature
  { productId: 'wave-fit', wing: 'health', kind: 'center', x: 0, z: -1.65, rotY: 0, camX: 0, camZ: 1.55, camYaw: 0, modelScale: 0.74 },

  // Right Wing — 뷰티관 (WAYXEL)
  { productId: 'wayxel-cream', wing: 'beauty', kind: 'right', x: 6.42, z: 2.2, rotY: -Math.PI / 2, camX: 3.7, camZ: 2.2, camYaw: -Math.PI / 2, modelScale: 0.54 },
  { productId: 'wayxel-booster', wing: 'beauty', kind: 'right', x: 6.42, z: -2.0, rotY: -Math.PI / 2, camX: 3.7, camZ: -2.0, camYaw: -Math.PI / 2, modelScale: 0.68 },
  { productId: 'A00163', wing: 'beauty', kind: 'right', x: 6.42, z: -6.2, rotY: -Math.PI / 2, camX: 3.7, camZ: -6.2, camYaw: -Math.PI / 2, modelScale: 0.66 },
];

export interface PedestalSpinnerEntry {
  id: string;
  wing: 'health' | 'beauty';
  spinner: THREE.Group;
  pivot: THREE.Group;
  baseY: number;
  halfH: number;
  glowRing: THREE.Mesh;
}

export interface PalaceShowroomBuildResult {
  pedestalSpinners: PedestalSpinnerEntry[];
  pedestalPlateMats: { id: string; mat: THREE.MeshBasicMaterial }[];
  healthWingBannerMat: THREE.MeshBasicMaterial;
  beautyWingBannerMat: THREE.MeshBasicMaterial;
  screenWallGroup: THREE.Group;
  productTargets: { mesh: THREE.Object3D; id: string; label: string; hoverRing: THREE.Mesh }[];
  exitDoorTarget: { mesh: THREE.Object3D; hoverRing: THREE.Mesh };
}

function buildChandelier(goldMat: THREE.Material): THREE.Group {
  const ch = new THREE.Group();
  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#fff8e8',
    emissive: '#ffe7b8',
    emissiveIntensity: 1.35,
    roughness: 0.12,
    metalness: 0.25,
  });

  // Suspension chain rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.35, 10), goldMat);
  rod.position.y = 0.68;
  ch.add(rod);

  // Sculpted central crystal finial
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.55, 16), goldMat);
  ch.add(core);

  // Two concentric rings of warm glowing candle arms & crystal drops
  [
    { r: 0.68, y: -0.05, count: 10 },
    { r: 0.42, y: 0.22, count: 6 },
  ].forEach((tier) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(tier.r, 0.018, 8, 32), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = tier.y;
    ch.add(ring);

    for (let i = 0; i < tier.count; i++) {
      const a = (i / tier.count) * Math.PI * 2;
      const cx = Math.cos(a) * tier.r;
      const cz = Math.sin(a) * tier.r;

      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.12, 8), crystalMat);
      candle.position.set(cx, tier.y + 0.07, cz);
      ch.add(candle);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), crystalMat);
      bulb.position.set(cx, tier.y + 0.145, cz);
      ch.add(bulb);

      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), crystalMat);
      drop.position.set(cx * 0.92, tier.y - 0.1, cz * 0.92);
      ch.add(drop);
    }
  });

  return ch;
}

function buildTopiary(goldMat: THREE.Material): THREE.Group {
  const grp = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.15, 0.42, 20), goldMat);
  pot.position.y = 0.21;
  grp.add(pot);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 10, 24), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;
  grp.add(rim);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.045, 0.65, 10),
    new THREE.MeshStandardMaterial({ color: '#5c412c', roughness: 0.9 }),
  );
  trunk.position.y = 0.68;
  grp.add(trunk);

  const foliage = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 22, 18),
    new THREE.MeshStandardMaterial({ color: '#46613a', roughness: 0.85 }),
  );
  foliage.position.y = 1.18;
  grp.add(foliage);
  return grp;
}

/** Open Bordeaux Wine-Red & Gold-Line luxury console table (NO glass case!) */
function buildWallConsole(wineMat: THREE.Material, goldMat: THREE.Material, topH = 0.96): THREE.Group {
  const g = new THREE.Group();
  const w = 1.78;
  const d = 0.72;

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 0.36, d + 0.34),
    new THREE.MeshBasicMaterial({ map: createSoftGlowTex(), color: '#140805', transparent: true, opacity: 0.44, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  g.add(shadow);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), wineMat);
  plinth.position.y = 0.05;
  g.add(plinth);

  const botTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.03, d + 0.06), goldMat);
  botTrim.position.y = 0.115;
  g.add(botTrim);

  const bodyH = topH - 0.22;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), wineMat);
  body.position.y = 0.124 + bodyH / 2;
  g.add(body);

  // Twin crisp recessed brushed-gold line frames on the front wine-red panels + side gold line frames!
  const panelY = 0.124 + bodyH / 2;
  const pH = bodyH - 0.15;
  const pW = w * 0.42;
  [-w * 0.24, w * 0.24].forEach((px) => {
    const fz = d / 2 + 0.007;
    const bar = 0.02;
    const topB = new THREE.Mesh(new THREE.BoxGeometry(pW, bar, 0.014), goldMat);
    topB.position.set(px, panelY + pH / 2, fz);
    const botB = new THREE.Mesh(new THREE.BoxGeometry(pW, bar, 0.014), goldMat);
    botB.position.set(px, panelY - pH / 2, fz);
    const lB = new THREE.Mesh(new THREE.BoxGeometry(bar, pH, 0.014), goldMat);
    lB.position.set(px - pW / 2, panelY, fz);
    const rB = new THREE.Mesh(new THREE.BoxGeometry(bar, pH, 0.014), goldMat);
    rB.position.set(px + pW / 2, panelY, fz);
    g.add(topB, botB, lB, rB);
  });
  // Side panel gold frames (left & right faces of cabinet)
  [-w / 2 - 0.007, w / 2 + 0.007].forEach((sx) => {
    const sW = d - 0.16;
    const bar = 0.02;
    const topB = new THREE.Mesh(new THREE.BoxGeometry(0.014, bar, sW), goldMat);
    topB.position.set(sx, panelY + pH / 2, 0);
    const botB = new THREE.Mesh(new THREE.BoxGeometry(0.014, bar, sW), goldMat);
    botB.position.set(sx, panelY - pH / 2, 0);
    const fB = new THREE.Mesh(new THREE.BoxGeometry(0.014, pH, bar), goldMat);
    fB.position.set(sx, panelY, sW / 2);
    const bB = new THREE.Mesh(new THREE.BoxGeometry(0.014, pH, bar), goldMat);
    bB.position.set(sx, panelY, -sW / 2);
    g.add(topB, botB, fB, bB);
  });

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.028, d + 0.06), goldMat);
  topTrim.position.y = topH - 0.086;
  g.add(topTrim);

  const topSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.072, d + 0.08), wineMat);
  topSlab.position.y = topH - 0.036;
  g.add(topSlab);

  // Gleaming gold upper perimeter hairline rim around the wine-red tabletop!
  const topGoldEdge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.095, 0.018, d + 0.095), goldMat);
  topGoldEdge.position.y = topH - 0.012;
  g.add(topGoldEdge);

  return g;
}

/** Sculptural Round Center Hero Bordeaux Wine-Red & Gold-Line Pedestal (NO glass dome!) */
function buildCenterRoundPedestal(wineMat: THREE.Material, goldMat: THREE.Material, topH = 1.04): THREE.Group {
  const g = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 1.85),
    new THREE.MeshBasicMaterial({ map: createSoftGlowTex(), color: '#140805', transparent: true, opacity: 0.48, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  g.add(shadow);

  // Stepped round wine plinth base + gold accent rings
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.09, 44), wineMat);
  base1.position.y = 0.045;
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.022, 12, 44), goldMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.1;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.65, 0.08, 44), wineMat);
  base2.position.y = 0.13;

  // Main curved glossy wine-burgundy drum shaft + double mid gold line rings + 8 vertical gold accent strips
  const bodyH = topH - 0.28;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, bodyH, 44), wineMat);
  drum.position.y = 0.17 + bodyH / 2;

  const lowerBand = new THREE.Mesh(new THREE.TorusGeometry(0.558, 0.014, 10, 44), goldMat);
  lowerBand.rotation.x = Math.PI / 2;
  lowerBand.position.y = 0.24;
  const upperBand = new THREE.Mesh(new THREE.TorusGeometry(0.528, 0.014, 10, 44), goldMat);
  upperBand.rotation.x = Math.PI / 2;
  upperBand.position.y = topH - 0.18;
  g.add(lowerBand, upperBand);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.016, bodyH - 0.14, 0.014), goldMat);
    strip.position.set(Math.sin(ang) * 0.542, 0.17 + bodyH / 2, Math.cos(ang) * 0.542);
    strip.rotation.y = ang;
    g.add(strip);
  }

  // Upper gold trim collar + overhanging round wine tabletop + gleaming gold top rim
  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.02, 12, 44), goldMat);
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.y = topH - 0.1;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.62, 0.09, 44), wineMat);
  cap.position.y = topH - 0.045;
  const capGold = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.016, 12, 44), goldMat);
  capGold.rotation.x = Math.PI / 2;
  capGold.position.y = topH - 0.008;

  g.add(base1, baseRing, base2, drum, neckRing, cap, capGold);
  return g;
}

function buildArchedWindow(goldMat: THREE.Material): THREE.Group {
  const win = new THREE.Group();
  const w = 2.28;
  const rectH = 2.65;
  const r = w / 2;

  // Bright sunlit ivory-sky & pale mint-garden window glass
  const shape = new THREE.Shape();
  shape.moveTo(-r, 0);
  shape.lineTo(-r, rectH);
  shape.absarc(0, rectH, r, Math.PI, 0, true);
  shape.lineTo(r, 0);
  shape.closePath();

  const paneMat = new THREE.MeshBasicMaterial({ color: '#f5efe4', toneMapped: false });
  const pane = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32), paneMat);
  win.add(pane);

  // Subtle mint-sage garden horizon tint on the lower half of the sunlit window (exact reference tint!)
  const garden = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.1, rectH * 0.72),
    new THREE.MeshBasicMaterial({ color: '#c4d8cc', transparent: true, opacity: 0.65, toneMapped: false }),
  );
  garden.position.set(0, rectH * 0.36 + 0.04, 0.008);
  win.add(garden);

  // Crisp white arched window mullions
  const muntinMat = new THREE.MeshStandardMaterial({ color: '#f4eee6', roughness: 0.45 });
  [-0.56, 0, 0.56].forEach((mx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.045, rectH + r * 0.88, 0.05), muntinMat);
    bar.position.set(mx, (rectH + r * 0.72) / 2, 0.025);
    win.add(bar);
  });
  [0.88, 1.76, rectH].forEach((my) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, 0.05), muntinMat);
    bar.position.set(0, my, 0.025);
    win.add(bar);
  });

  // Outer gold arch frame + white marble sill
  const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.09, rectH, 0.09), goldMat);
  leftFrame.position.set(-r - 0.03, rectH / 2, 0.03);
  const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.09, rectH, 0.09), goldMat);
  rightFrame.position.set(r + 0.03, rectH / 2, 0.03);
  const archFrame = new THREE.Mesh(new THREE.TorusGeometry(r + 0.03, 0.055, 12, 36, Math.PI), goldMat);
  archFrame.position.set(0, rectH, 0.03);

  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.46, 0.09, 0.24),
    new THREE.MeshStandardMaterial({ color: '#efe7dc', roughness: 0.3 }),
  );
  sill.position.set(0, -0.04, 0.08);

  // Soft warm LED cove strip tucked under the windowsill
  const underGlow = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.16, 0.025, 0.04),
    new THREE.MeshBasicMaterial({ color: '#fff3d6' }),
  );
  underGlow.position.set(0, -0.1, 0.12);

  win.add(leftFrame, rightFrame, archFrame, sill, underGlow);
  return win;
}

function buildArchedPainting(tex: THREE.Texture, goldMat: THREE.Material): THREE.Group {
  const art = new THREE.Group();
  const w = 2.18;
  const rectH = 2.45;
  const r = w / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-r, 0);
  shape.lineTo(-r, rectH);
  shape.absarc(0, rectH, r, Math.PI, 0, true);
  shape.lineTo(r, 0);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 32);
  // Normalize UVs cleanly to [0..1] for the arched painting texture
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  const totalH = rectH + r;
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + r) / w;
    uvs[i * 2 + 1] = pos.getY(i) / totalH;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const canvas = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  art.add(canvas);

  // Ornate gold arch frame
  const leftF = new THREE.Mesh(new THREE.BoxGeometry(0.1, rectH, 0.09), goldMat);
  leftF.position.set(-r - 0.04, rectH / 2, 0.03);
  const rightF = new THREE.Mesh(new THREE.BoxGeometry(0.1, rectH, 0.09), goldMat);
  rightF.position.set(r + 0.04, rectH / 2, 0.03);
  const botF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.1, 0.09), goldMat);
  botF.position.set(0, -0.04, 0.03);
  const archF = new THREE.Mesh(new THREE.TorusGeometry(r + 0.04, 0.055, 12, 36, Math.PI), goldMat);
  archF.position.set(0, rectH, 0.03);

  art.add(leftF, rightF, botF, archF);
  return art;
}

function buildFlutedPilaster(marbleMat: THREE.Material, goldMat: THREE.Material, height: number): THREE.Group {
  const pil = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.22), goldMat);
  base.position.y = 0.12;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.36, height - 0.48, 0.16), marbleMat);
  shaft.position.y = height / 2;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.24), goldMat);
  cap.position.y = height - 0.12;
  pil.add(base, shaft, cap);
  return pil;
}

export function buildPalaceShowroom(
  g: THREE.Group,
  texLoader: THREE.TextureLoader,
  lang: LangCode,
): PalaceShowroomBuildResult {
  const gltfLoader = new GLTFLoader();
  const t = UI_TEXT[lang];

  const HALL_W = 14.8;
  const HALL_H = 6.7;
  const BACK_Z = -10.2;
  const FRONT_Z = 8.4;
  const HALL_L = FRONT_Z - BACK_Z; // 18.6m
  const MID_Z = (BACK_Z + FRONT_Z) / 2; // -0.9m

  // Dedicated warm gallery interior lights inside the Showroom group!
  const warmFill = new THREE.HemisphereLight('#fff5e6', '#d8bcae', 1.15);
  g.add(warmFill);

  const sunDir = new THREE.DirectionalLight('#fff0d2', 1.45);
  sunDir.position.set(10, 6.2, 1.5);
  g.add(sunDir);

  const chandelierLight1 = new THREE.PointLight('#ffe8c0', 38, 22, 1.6);
  chandelierLight1.position.set(0, 5.2, 0.4);
  const chandelierLight2 = new THREE.PointLight('#ffe6ba', 30, 20, 1.6);
  chandelierLight2.position.set(0, 5.1, -6.4);
  g.add(chandelierLight1, chandelierLight2);

  // Architectural PBR Materials: Blush-Champagne Palace + Deep Bordeaux Wine-Red & Gleaming Gold Display Cabinets!
  const wallMat = new THREE.MeshStandardMaterial({ color: '#c2a49b', roughness: 0.86, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e0b85c', roughness: 0.22, metalness: 0.86 });
  const whiteMarbleMat = new THREE.MeshStandardMaterial({
    map: createWhiteMarbleTex(),
    color: '#efe8df',
    roughness: 0.24,
    metalness: 0.06,
  });
  const mahoganyMat = new THREE.MeshStandardMaterial({
    map: createWineCabinetTex(),
    color: '#c92e4e',
    roughness: 0.26,
    metalness: 0.14,
  });

  // 1. POLISHED IVORY MARBLE FLOOR WITH DUSTY-ROSE CORNER DIAMONDS
  const floorTex = createPalaceMarbleFloorTex();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(HALL_W, HALL_L),
    new THREE.MeshStandardMaterial({ map: floorTex, color: '#e8ddd0', roughness: 0.22, metalness: 0.08 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, MID_Z);
  g.add(floor);

  // Warm sunlit arched windowpane light patches cast diagonally across the marble floor from the 3 right windows!
  const sunPatchTex = createWindowSunPatchTex();
  const sunPatchMat = new THREE.MeshBasicMaterial({
    map: sunPatchTex,
    color: '#ffeec6',
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  [2.2, -2.0, -6.2].forEach((wz) => {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 8.0), sunPatchMat);
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = Math.PI / 2 + 0.06;
    patch.position.set(2.2, 0.008, wz + 0.8);
    g.add(patch);
  });

  // 2. COFFERED CREAM CEILING WITH 8-POINT GOLD STAR MEDALLIONS + CENTRAL DOMED ROTUNDA
  const ceilTex = createCofferedCeilingTex();
  ceilTex.repeat.set(3, 4);
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(HALL_W, HALL_L),
    new THREE.MeshStandardMaterial({ map: ceilTex, color: '#dfd0bc', roughness: 0.72 }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, HALL_H, MID_Z);
  g.add(ceil);

  // Circular gold-trimmed recessed rotunda dome above foreground colonnade (visible right at top center of hero vista!)
  const domeZ = 1.65;
  const domeRim = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.14, 16, 64), goldMat);
  domeRim.rotation.x = Math.PI / 2;
  domeRim.position.set(0, HALL_H - 0.04, domeZ);
  const domeCap = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#dec9aa', roughness: 0.6, side: THREE.BackSide }),
  );
  domeCap.scale.y = 0.42;
  domeCap.position.set(0, HALL_H - 0.02, domeZ);
  g.add(domeRim, domeCap);

  // Two crystal chandeliers suspended from the rotunda & ahead of the WAKE Korea monitor
  const ch1 = buildChandelier(goldMat);
  ch1.position.set(0, HALL_H - 1.05, domeZ);
  const ch2 = buildChandelier(goldMat);
  ch2.position.set(0, HALL_H - 1.35, -6.4);
  ch2.scale.setScalar(0.84);
  g.add(ch1, ch2);

  // 3. FOUR REAL 3D BLUSH-ROSE CREAM WALLS + GOLD BASEBOARD, DADO RAIL & CORNICE
  const addWall = (w: number, h: number, px: number, pz: number, ry: number) => {
    const grp = new THREE.Group();
    grp.position.set(px, 0, pz);
    grp.rotation.y = ry;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    plane.position.y = h / 2;
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.08), goldMat);
    baseboard.position.set(0, 0.08, 0.03);
    const dado = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.06), goldMat);
    dado.position.set(0, 1.38, 0.03);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, 0.18), goldMat);
    cornice.position.set(0, h - 0.12, 0.07);
    grp.add(plane, baseboard, dado, cornice);
    g.add(grp);
  };
  addWall(HALL_W, HALL_H, 0, BACK_Z, 0);
  addWall(HALL_W, HALL_H, 0, FRONT_Z, Math.PI);
  addWall(HALL_L, HALL_H, -HALL_W / 2, MID_Z, Math.PI / 2);
  addWall(HALL_L, HALL_H, HALL_W / 2, MID_Z, -Math.PI / 2);

  // 4. FOUR SMOOTH WHITE MARBLE COLUMNS WITH GOLD BASES & CAPITALS (exact 2x2 colonnade!)
  [
    [-3.15, 1.4],
    [3.15, 1.4],
    [-3.15, -5.0],
    [3.15, -5.0],
  ].forEach(([cx, cz]) => {
    const col = new THREE.Group();
    col.position.set(cx, 0, cz);
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.45, 0.14, 32), goldMat);
    base1.position.y = 0.07;
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.39, 0.16, 32), goldMat);
    base2.position.y = 0.22;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.275, HALL_H - 0.62, 32), whiteMarbleMat);
    shaft.position.y = HALL_H / 2;
    const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.27, 0.28, 32), goldMat);
    cap1.position.y = HALL_H - 0.28;
    const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), goldMat);
    cap2.position.y = HALL_H - 0.07;
    col.add(base1, base2, shaft, cap1, cap2);
    g.add(col);
  });

  // 5. BACK WALL: HUGE LUXURY "WAKE Korea" MONITOR + CONCIERGE COUNTER + 2 TOPIARIES!
  const monW = 5.45;
  const monH = 2.58;
  const monFrame = new THREE.Mesh(new THREE.BoxGeometry(monW + 0.16, monH + 0.16, 0.12), goldMat);
  monFrame.position.set(0, 3.22, BACK_Z + 0.07);
  const monScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(monW, monH),
    new THREE.MeshBasicMaterial({ map: createWakeMonitorTex(), toneMapped: false }),
  );
  monScreen.position.set(0, 3.22, BACK_Z + 0.14);
  g.add(monFrame, monScreen);

  // Back Bordeaux wine-red & brushed-gold concierge desk beneath the WAKE Korea monitor
  const desk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.98, 0.78), mahoganyMat);
  desk.position.set(0, 0.49, BACK_Z + 1.05);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(5.32, 0.07, 0.88), whiteMarbleMat);
  deskTop.position.set(0, 1.0, BACK_Z + 1.05);
  const deskGoldBot = new THREE.Mesh(new THREE.BoxGeometry(5.26, 0.035, 0.82), goldMat);
  deskGoldBot.position.set(0, 0.1, BACK_Z + 1.05);
  const deskGoldTop = new THREE.Mesh(new THREE.BoxGeometry(5.26, 0.028, 0.82), goldMat);
  deskGoldTop.position.set(0, 0.94, BACK_Z + 1.05);
  g.add(desk, deskTop, deskGoldBot, deskGoldTop);
  // Crisp vertical gold panel lines across the wine-red concierge desk front
  [-1.7, 0, 1.7].forEach((dx) => {
    const fz = BACK_Z + 1.05 + 0.398;
    const pW = 1.46;
    const pH = 0.62;
    const py = 0.52;
    const topB = new THREE.Mesh(new THREE.BoxGeometry(pW, 0.02, 0.014), goldMat);
    topB.position.set(dx, py + pH / 2, fz);
    const botB = new THREE.Mesh(new THREE.BoxGeometry(pW, 0.02, 0.014), goldMat);
    botB.position.set(dx, py - pH / 2, fz);
    const lB = new THREE.Mesh(new THREE.BoxGeometry(0.02, pH, 0.014), goldMat);
    lB.position.set(dx - pW / 2, py, fz);
    const rB = new THREE.Mesh(new THREE.BoxGeometry(0.02, pH, 0.014), goldMat);
    rB.position.set(dx + pW / 2, py, fz);
    g.add(topB, botB, lB, rB);
  });

  // Symmetrical round green topiary trees in gold urns flanking the concierge desk
  [-3.35, 3.35].forEach((tx) => {
    const top = buildTopiary(goldMat);
    top.position.set(tx, 0, BACK_Z + 1.15);
    g.add(top);
  });

  // Rear Wall (z = +8.4): Grand dark-mahogany & gold double palace entrance/exit doors -> returns to Gallery!
  const rearDoor = new THREE.Group();
  rearDoor.position.set(0, 0, FRONT_Z - 0.08);
  rearDoor.rotation.y = Math.PI;
  const rdFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.45, 0.16), goldMat);
  rdFrame.position.y = 2.22;
  const rdLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.94, 4.28, 0.12), mahoganyMat);
  rdLeaf.position.set(0, 2.14, 0.04);
  const rdMid = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.28, 0.14), goldMat);
  rdMid.position.set(0, 2.14, 0.05);
  // Subtle warm brass exit door glow halo + handles + clickable exit hitbox
  const rdHandleL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 12), goldMat);
  rdHandleL.position.set(-0.22, 1.95, 0.14);
  const rdHandleR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 12), goldMat);
  rdHandleR.position.set(0.22, 1.95, 0.14);
  const exitGlow = new THREE.Mesh(
    new THREE.RingGeometry(1.52, 1.62, 40, 1, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#ffe39e', transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
  );
  exitGlow.position.set(0, 3.0, 0.12);
  const exitHit = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 4.5),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }),
  );
  exitHit.position.set(0, 2.25, 0.16);
  rearDoor.add(rdFrame, rdLeaf, rdMid, rdHandleL, rdHandleR, exitGlow, exitHit);
  g.add(rearDoor);
  const exitDoorTarget = { mesh: exitHit, hoverRing: exitGlow };
  [-2.35, 2.35].forEach((tx) => {
    const top = buildTopiary(goldMat);
    top.position.set(tx, 0, FRONT_Z - 0.9);
    g.add(top);
  });

  // 6. RIGHT WALL: 3 TALL ARCHED SUNLIT WINDOWS + FLUTED PILASTERS + SOFT VOLUMETRIC SUNBEAMS
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffefd0',
    transparent: true,
    opacity: 0.055,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  [2.2, -2.0, -6.2].forEach((wz) => {
    const win = buildArchedWindow(goldMat);
    win.rotation.y = -Math.PI / 2;
    win.position.set(HALL_W / 2 - 0.04, 1.72, wz);
    g.add(win);

    // Subtle volumetric sunbeam sloping down from arched window across the room
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 7.2), beamMat);
    beam.position.set(4.5, 2.6, wz + 0.35);
    beam.rotation.z = 0.72;
    beam.rotation.y = 0.16;
    g.add(beam);
  });
  [4.3, 0.1, -4.1, -8.3].forEach((pz) => {
    const pilR = buildFlutedPilaster(whiteMarbleMat, goldMat, HALL_H);
    pilR.rotation.y = -Math.PI / 2;
    pilR.position.set(HALL_W / 2 - 0.08, 0, pz);
    g.add(pilR);

    const pilL = buildFlutedPilaster(whiteMarbleMat, goldMat, HALL_H);
    pilL.rotation.y = Math.PI / 2;
    pilL.position.set(-HALL_W / 2 + 0.08, 0, pz);
    g.add(pilL);
  });

  // 7. LEFT WALL: 3 TALL ARCHED GOLD-FRAMED FLORAL OIL PAINTINGS
  const floralTex1 = texLoader.load('./scenes/showroom_floral_1.jpg');
  floralTex1.colorSpace = THREE.SRGBColorSpace;
  const floralTex2 = texLoader.load('./scenes/showroom_floral_2.jpg');
  floralTex2.colorSpace = THREE.SRGBColorSpace;
  [
    { z: 2.2, tex: floralTex1 },
    { z: -2.0, tex: floralTex2 },
    { z: -6.2, tex: floralTex1 },
  ].forEach(({ z, tex }) => {
    const art = buildArchedPainting(tex, goldMat);
    art.rotation.y = Math.PI / 2;
    art.position.set(-HALL_W / 2 + 0.06, 1.82, z);
    g.add(art);
  });

  // 8. WING SIGNS mounted cleanly above the Left (건강식품관) & Right (뷰티관 WAYXEL) center consoles (zero pillar block!)
  const healthWingBannerMat = new THREE.MeshBasicMaterial({
    map: createWingBannerTex(`🌿 ${t.wingHealth}`, '#2dd4bf', 'rgba(13, 28, 26, 0.88)'),
    transparent: true,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const healthSign = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.42), healthWingBannerMat);
  healthSign.position.set(-7.15, 2.02, -2.0);
  healthSign.rotation.y = Math.PI / 2;
  g.add(healthSign);

  const beautyWingBannerMat = new THREE.MeshBasicMaterial({
    map: createWingBannerTex(`✨ ${t.wingBeauty}`, '#c084fc', 'rgba(28, 15, 42, 0.88)'),
    transparent: true,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const beautySign = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.42), beautyWingBannerMat);
  beautySign.position.set(7.15, 2.02, -2.0);
  beautySign.rotation.y = -Math.PI / 2;
  g.add(beautySign);

  // 9. OPEN MAHOGANY DISPLAY CONSOLES (3 Left 건강식품관 + 1 Center Round Hero + 3 Right 뷰티관)
  //    EVERY .glb PRODUCT IS PHYSICALLY SEATED ON ITS SOLID 3D TABLETOP + DEDICATED OVERHEAD MUSEUM SPOTLIGHT!
  const pedestalSpinners: PedestalSpinnerEntry[] = [];
  const pedestalPlateMats: { id: string; mat: THREE.MeshBasicMaterial }[] = [];
  const productTargets: { mesh: THREE.Object3D; id: string; label: string; hoverRing: THREE.Mesh }[] = [];

  const poolTex = createSoftGlowTex();
  const lensMat = new THREE.MeshBasicMaterial({ color: '#fff9e8', toneMapped: false });

  SHOWROOM_SLOTS.forEach((slot) => {
    const prod = PRODUCTS.find((p) => p.id === slot.productId);
    if (!prod) return;

    const topH = slot.kind === 'center' ? 1.04 : 0.96;
    const ped =
      slot.kind === 'center'
        ? buildCenterRoundPedestal(mahoganyMat, goldMat, topH)
        : buildWallConsole(mahoganyMat, goldMat, topH);
    ped.position.set(slot.x, 0, slot.z);
    ped.rotation.y = slot.rotY;
    g.add(ped);

    // --- DEDICATED OVERHEAD MUSEUM SPOTLIGHT DESCENDING DIRECTLY ONTO THIS TABLE PRODUCT ---
    const fixtureY = HALL_H - 0.05;
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(slot.x, topH + 0.18, slot.z);
    g.add(spotTarget);

    // 1) Recessed brushed-gold ceiling downlight bezel + glowing warm LED lens directly overhead
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.08, 24), goldMat);
    bezel.position.set(slot.x, fixtureY, slot.z);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(slot.x, fixtureY - 0.042, slot.z);
    g.add(bezel, lens);

    // 2) Real 3D SpotLight shining straight down onto the product & mahogany tabletop!
    const spotColor = slot.kind === 'center' ? '#fff4d8' : prod.wing === 'beauty' ? '#fff4f8' : '#fff5de';
    const spotLight = new THREE.SpotLight(spotColor, slot.kind === 'center' ? 28 : 22, 9.2, 0.36, 0.72, 1.4);
    spotLight.position.set(slot.x, fixtureY - 0.08, slot.z);
    spotLight.target = spotTarget;
    g.add(spotLight);

    // 3) Silky Fresnel-feathered volumetric downward spotlight cone (zero hard edges over WAKE Korea monitor!)
    const beamH = fixtureY - topH - 0.02;
    const beamMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(spotColor) },
        uOpacity: { value: slot.kind === 'center' ? 0.34 : 0.3 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vViewNormal;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vViewNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vViewNormal;
        varying vec3 vViewPos;
        void main() {
          // Soft Fresnel silhouette falloff: outer cone edges dissolve to 0.0 cleanly!
          float facing = abs(dot(normalize(vViewNormal), normalize(vViewPos)));
          float edgeSoft = pow(clamp(facing, 0.0, 1.0), 1.85);
          // Smooth vertical fade: bright near ceiling fixture (vUv.y=1), glowing over product, soft fade at table (vUv.y=0)
          float vertFade = smoothstep(0.0, 0.24, vUv.y) * (0.35 + 0.65 * pow(vUv.y, 1.15));
          float alpha = uOpacity * edgeSoft * vertFade;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const beamCone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, slot.kind === 'center' ? 0.92 : 0.82, beamH, 40, 1, true),
      beamMat,
    );
    beamCone.position.set(slot.x, topH + beamH / 2, slot.z);
    g.add(beamCone);

    // 4) Warm glowing spotlight pool landing directly on the mahogany tabletop beneath the product!
    const lightPool = new THREE.Mesh(
      new THREE.PlaneGeometry(slot.kind === 'center' ? 1.18 : 1.12, slot.kind === 'center' ? 1.18 : 0.68),
      new THREE.MeshBasicMaterial({
        map: poolTex,
        color: spotColor,
        transparent: true,
        opacity: 0.46,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    lightPool.rotation.x = -Math.PI / 2;
    lightPool.position.y = topH + 0.003;
    ped.add(lightPool);

    // Subtle tabletop contact shadow & accent ring flush on topH
    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.3, 28),
      new THREE.MeshBasicMaterial({ color: '#100704', transparent: true, opacity: 0.42, depthWrite: false }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = topH + 0.002;
    ped.add(contactShadow);

    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.34, 36),
      new THREE.MeshBasicMaterial({ color: prod.accentColor, transparent: true, opacity: 0.58, side: THREE.DoubleSide }),
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = topH + 0.004;
    ped.add(glowRing);

    // Physically seated rotating 3D .glb model with centered pivot so levitating allows full top/bottom/side 360° orbit!
    const baseY = topH + 0.005;
    const spinner = new THREE.Group();
    spinner.position.y = baseY;
    ped.add(spinner);

    const pivot = new THREE.Group();
    spinner.add(pivot);

    const entry: PedestalSpinnerEntry = { id: prod.id, wing: prod.wing, spinner, pivot, baseY, halfH: 0.28, glowRing };
    pedestalSpinners.push(entry);

    gltfLoader.load(prod.glbUrl, (gltf) => {
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const centre = box.getCenter(new THREE.Vector3());
      const sc = slot.modelScale / Math.max(size.x, size.y, size.z, 1e-5);
      root.scale.setScalar(sc);
      const halfH = (size.y * sc) / 2;
      entry.halfH = halfH;
      // Center mesh on pivot (0,0,0) and lift pivot by halfH so exact bottom rests at y = 0 (tabletop) when seated!
      root.position.set(-centre.x * sc, -centre.y * sc, -centre.z * sc);
      pivot.position.y = halfH;
      pivot.add(root);
    });

    // Clean luxury gold-bordered nameplate mounted flush on the pedestal front
    const plateMat = new THREE.MeshBasicMaterial({
      map: createPlaqueTex('', prod.name[lang], prod.priceLabel, prod.accentColor),
      toneMapped: false,
    });
    pedestalPlateMats.push({ id: prod.id, mat: plateMat });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(slot.kind === 'center' ? 0.62 : 0.78, 0.22), plateMat);
    plate.position.set(0, topH * 0.62, slot.kind === 'center' ? 0.56 : 0.38);
    ped.add(plate);

    // Generous clickable hitbox covering both seated & levitated height above the pedestal!
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(slot.kind === 'center' ? 1.3 : 1.75, 2.35, slot.kind === 'center' ? 1.3 : 1.05),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }),
    );
    hitBox.position.y = 1.18;
    ped.add(hitBox);

    productTargets.push({ mesh: hitBox, id: prod.id, label: prod.name[lang], hoverRing: glowRing });
  });

  // 10. BACKGROUND-FREE FLOATING 3D remotion/three-screens Official Frames (1.5x larger, half speed!)
  //     Cleanly framed ABOVE the WAKE Korea monitor & BELOW the rotunda dome (zero overlap!)
  const screenWallGroup = new THREE.Group();
  screenWallGroup.position.set(0, 4.46, -3.1);
  screenWallGroup.rotation.y = -0.04;
  g.add(screenWallGroup);

  return {
    pedestalSpinners,
    pedestalPlateMats,
    healthWingBannerMat,
    beautyWingBannerMat,
    screenWallGroup,
    productTargets,
    exitDoorTarget,
  };
}
