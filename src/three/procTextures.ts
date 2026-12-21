import * as THREE from 'three';

function mkCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export function createOakTex(staves = 18, dark = false): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(1024, 1024);
  const w = c.width / staves;
  for (let i = 0; i < staves; i++) {
    const shade = (Math.sin(i * 2.4 + 0.5) * 0.5 + 0.5) * 28;
    const r = (dark ? 74 : 144) + shade;
    const g = (dark ? 48 : 108) + shade * 0.72;
    const b = (dark ? 32 : 72) + shade * 0.48;
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    ctx.fillRect(i * w, 0, w, c.height);
    for (let k = 0; k < 34; k++) {
      const gx = i * w + Math.random() * w;
      ctx.strokeStyle = `rgba(${dark ? 28 : 66},${dark ? 16 : 42},${dark ? 10 : 24},${0.06 + Math.random() * 0.11})`;
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      for (let y = 0; y <= c.height; y += 64) {
        ctx.lineTo(gx + Math.sin(y * 0.015 + k) * 3, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20,12,6,0.42)';
    ctx.fillRect(i * w, 0, 2.5, c.height);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Luxury Palace Ivory Marble Tile Floor with Dusty-Rose Rotated Corner Diamonds (exact reference pattern!) */
export function createPalaceMarbleFloorTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(1024, 1024);
  // Warm cream-ivory polished marble base
  ctx.fillStyle = '#e7ddd0';
  ctx.fillRect(0, 0, 1024, 1024);

  const cells = 4;
  const s = 1024 / cells;

  // Delicate natural cream-grey marble veining across tiles
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const shade = ((x * 7 + y * 13) % 5) * 2 - 4;
      ctx.fillStyle = `rgb(${232 + shade}, ${221 + shade}, ${208 + shade})`;
      ctx.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
      for (let v = 0; v < 10; v++) {
        ctx.strokeStyle = `rgba(170, 152, 138, ${0.11 + Math.random() * 0.12})`;
        ctx.lineWidth = 1.2 + Math.random() * 2.8;
        ctx.beginPath();
        let px = x * s + Math.random() * s;
        let py = y * s;
        ctx.moveTo(px, py);
        for (let step = 1; step <= 5; step++) {
          px += (Math.random() - 0.5) * 42;
          py = y * s + (step / 5) * s;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      // Subtle grout line
      ctx.strokeStyle = 'rgba(164, 144, 130, 0.34)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * s, y * s, s, s);
    }
  }

  // Dusty-rose / terracotta rotated diamond cabochon tiles at EVERY grid corner intersection!
  const dHalf = s * 0.165;
  for (let y = 0; y <= cells; y++) {
    for (let x = 0; x <= cells; x++) {
      const cx = x * s;
      const cy = y * s;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#b47c75';
      ctx.fillRect(-dHalf, -dHalf, dHalf * 2, dHalf * 2);
      ctx.strokeStyle = 'rgba(130, 88, 82, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-dHalf, -dHalf, dHalf * 2, dHalf * 2);
      ctx.restore();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4.5, 6);
  t.anisotropy = 8;
  return t;
}

/** Back-Wall Luxury Dark Espresso Monitor displaying glowing gold "WAKE Korea" */
export function createWakeMonitorTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(1600, 760);
  // Deep warm dark espresso-chocolate glossy screen gradient matching reference monitor
  const bg = ctx.createRadialGradient(800, 340, 40, 800, 380, 920);
  bg.addColorStop(0, '#361914');
  bg.addColorStop(0.45, '#1d0b08');
  bg.addColorStop(1, '#0d0403');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1600, 760);

  // Subtle vertical specular spotlight sheen down the center (exact chandelier reflection feel!)
  const sheen = ctx.createLinearGradient(580, 0, 1020, 0);
  sheen.addColorStop(0, 'rgba(255, 224, 175, 0)');
  sheen.addColorStop(0.5, 'rgba(255, 226, 178, 0.08)');
  sheen.addColorStop(1, 'rgba(255, 224, 175, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 1600, 760);

  // Soft golden bokeh glow orbs reflected near upper center
  [160, 265].forEach((gy, i) => {
    const g = ctx.createRadialGradient(800, gy, 4, 800, gy, i === 0 ? 58 : 42);
    g.addColorStop(0, 'rgba(255, 245, 220, 0.72)');
    g.addColorStop(0.35, 'rgba(246, 206, 134, 0.24)');
    g.addColorStop(1, 'rgba(246, 206, 134, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(800, gy, i === 0 ? 58 : 42, 0, Math.PI * 2);
    ctx.fill();
  });

  // Main luxury serif gold lettering: WAKE Korea
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(240, 198, 120, 0.75)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#e8c47c';
  ctx.font = '600 124px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('W A K E   K o r e a', 800, 412);

  ctx.shadowBlur = 10;
  ctx.fillStyle = 'rgba(232, 196, 124, 0.8)';
  ctx.font = '500 30px "Cormorant Garamond", "Noto Sans KR", serif';
  ctx.fillText('W E L L N E S S   &   B E A U T Y   M A I S O N', 800, 505);
  ctx.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Sunlit arched windowpane projection light texture for the palace floor */
export function createWindowSunPatchTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  // Soft warm sunlight arch mask
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, 'rgba(255, 244, 214, 0.42)');
  g.addColorStop(0.65, 'rgba(255, 236, 196, 0.28)');
  g.addColorStop(1, 'rgba(255, 230, 185, 0.04)');

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(80, 500);
  ctx.lineTo(80, 210);
  ctx.arc(256, 210, 176, Math.PI, 0, false);
  ctx.lineTo(432, 500);
  ctx.closePath();
  ctx.fill();

  // Crisp shadow muntin grid bars subtracted out of the light patch
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  [168, 256, 344].forEach((x) => ctx.fillRect(x - 7, 30, 14, 470));
  [185, 285, 385].forEach((y) => ctx.fillRect(70, y - 7, 372, 14));

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createWhiteMarbleTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(512, 512);
  ctx.fillStyle = '#f2ede6';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 28; i++) {
    ctx.strokeStyle = `rgba(152,145,138,${0.08 + Math.random() * 0.14})`;
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.beginPath();
    let x = Math.random() * 512;
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) {
      x += (Math.random() - 0.5) * 28;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Image-4 Coffered Palace Ceiling with Gold Star Medallions */
export function createCofferedCeilingTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(1024, 1024);
  ctx.fillStyle = '#e7dac6';
  ctx.fillRect(0, 0, 1024, 1024);
  const cells = 4;
  const s = 1024 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.strokeStyle = '#c49d56';
      ctx.lineWidth = 10;
      ctx.strokeRect(x * s + 14, y * s + 14, s - 28, s - 28);
      ctx.fillStyle = '#dfd0b8';
      ctx.fillRect(x * s + 24, y * s + 24, s - 48, s - 48);
      // Gold 8-point star in center
      const cx = x * s + s / 2;
      const cy = y * s + s / 2;
      ctx.fillStyle = '#cfa758';
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const rad = k % 2 === 0 ? 44 : 18;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

export function createTravertineTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(512, 512);
  ctx.fillStyle = '#dfd6c8';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 360; i++) {
    const y = Math.random() * 512;
    const h = 1 + Math.random() * 4;
    const v = 200 + Math.random() * 34;
    ctx.fillStyle = `rgba(${v | 0},${(v - 9) | 0},${(v - 20) | 0},${0.16 + Math.random() * 0.2})`;
    ctx.fillRect(0, y, 512, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createMahoganyTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(512, 512);
  ctx.fillStyle = '#3b2419';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * 512;
    const w = 1 + Math.random() * 5;
    ctx.fillStyle = `rgba(${24 + (Math.random() * 24) | 0}, ${13 + (Math.random() * 14) | 0}, ${8 + (Math.random() * 10) | 0}, ${0.18 + Math.random() * 0.28})`;
    ctx.fillRect(x, 0, w, 512);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Deep Luxury Bordeaux Wine-Red Satin Lacquer Texture for Showroom Display Consoles */
export function createWineCabinetTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#6e1429');
  grad.addColorStop(0.5, '#580e1f');
  grad.addColorStop(1, '#470a18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  // Subtle refined satin lacquer wood-grain shimmer
  for (let i = 0; i < 110; i++) {
    const x = Math.random() * 512;
    const w = 1 + Math.random() * 4;
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright
      ? `rgba(148, 36, 62, ${0.08 + Math.random() * 0.14})`
      : `rgba(42, 6, 14, ${0.14 + Math.random() * 0.18})`;
    ctx.fillRect(x, 0, w, 512);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createPlaqueTex(num: string, title: string, sub: string, accent = '#e6c580'): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(1024, 300);
  ctx.fillStyle = 'rgba(18, 15, 13, 0.94)';
  ctx.fillRect(0, 0, 1024, 300);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 1004, 280);

  ctx.fillStyle = accent;
  ctx.font = '700 32px "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(num ? `${num} · ${sub}` : sub, 512, 78);

  ctx.fillStyle = '#fff8ec';
  ctx.font = '800 62px "Noto Sans KR", sans-serif';
  ctx.fillText(title, 512, 186);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createWakeLettersTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(1400, 320);
  ctx.clearRect(0, 0, 1400, 320);
  ctx.shadowColor = 'rgba(255, 212, 130, 0.9)';
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#f8dfa4';
  ctx.font = '700 165px "Cormorant Garamond", "Noto Sans KR", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WAKE Korea', 700, 165);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff4d6';
  ctx.strokeText('WAKE Korea', 700, 165);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createWingBannerTex(label: string, accent: string, bg: string): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(1024, 200);
  ctx.clearRect(0, 0, 1024, 200);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(40, 22, 944, 156, 78);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#fff9ee';
  ctx.font = '800 68px "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 512, 102);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createSoftGlowTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,244,218,0.85)');
  g.addColorStop(0.4, 'rgba(255,236,192,0.28)');
  g.addColorStop(1, 'rgba(255,236,192,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Realistic dark elliptical foot-contact ambient occlusion shadow (anchors standing/walking person onto stone floor!) */
export function createContactShadowTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(256, 128);
  ctx.clearRect(0, 0, 256, 128);
  ctx.save();
  ctx.scale(1, 0.5);
  // Crisp dark warm-umber contact core directly under sneakers + soft stone ambient occlusion falloff
  const outer = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  outer.addColorStop(0.0, 'rgba(18, 12, 7, 0.86)');
  outer.addColorStop(0.36, 'rgba(22, 15, 9, 0.62)');
  outer.addColorStop(0.66, 'rgba(28, 20, 12, 0.26)');
  outer.addColorStop(1.0, 'rgba(28, 20, 12, 0.0)');
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, 256, 256);
  ctx.restore();
  return new THREE.CanvasTexture(c);
}

/** Vertical fading volumetric spotlight cone texture descending from ceiling downlights onto each product */
export function createSpotlightBeamTex(): THREE.CanvasTexture {
  const [c, ctx] = mkCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);

  // Smooth vertical gradient: bright glowing aperture at top -> luminous cone around product -> soft fade at table
  const vg = ctx.createLinearGradient(0, 0, 0, 512);
  vg.addColorStop(0.0, 'rgba(255, 249, 232, 0.52)');
  vg.addColorStop(0.18, 'rgba(255, 242, 210, 0.34)');
  vg.addColorStop(0.65, 'rgba(255, 238, 198, 0.16)');
  vg.addColorStop(0.92, 'rgba(255, 234, 190, 0.06)');
  vg.addColorStop(1.0, 'rgba(255, 234, 190, 0.0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle vertical luminous streaks inside the volumetric dust beam
  for (let i = 0; i < 9; i++) {
    const x = (i + 0.5) * (256 / 9);
    const sg = ctx.createLinearGradient(x - 14, 0, x + 14, 0);
    sg.addColorStop(0, 'rgba(255,250,235,0)');
    sg.addColorStop(0.5, 'rgba(255,250,235,0.08)');
    sg.addColorStop(1, 'rgba(255,250,235,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x - 14, 0, 28, 470);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
