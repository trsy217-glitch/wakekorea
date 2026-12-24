import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { X, RotateCw, ShoppingBag, ExternalLink, Layers } from 'lucide-react';
import { LangCode, ProductItem, UI_TEXT } from '../data/content';
import { useViewport } from '../hooks/useViewport';

interface ThreeModelModalProps {
  product: ProductItem | null;
  lang: LangCode;
  onClose: () => void;
}

const TEAL = '#2dd4bf';
const GOLD = '#e0bd7c';

/**
 * Exact interactive implementation of connect-ai-motion "remotion/three-model":
 * - NO hand! Real uncompressed .glb 3D model spinning smoothly on a studio turntable.
 * - wire = true: starts as glowing teal wireframe over matte dark clay (#3a342d),
 *   then at 45% of the reveal sequence ("shade" cue), two opposing Three.js localClippingPlanes
 *   sweep cleanly upward from ground to top so the real PBR textured material rises through the wireframe!
 * - Turntable base: matte plinth (#17140f), teal outer ring, subtle inner cream ring, 8 radial tick marks.
 * - Studio lights: warm key + soft fill + teal back pointLight.
 * - Plus 360° interactive drag orbit, wireframe->material replay button, and direct wakekor.co.kr purchase!
 */
export const ThreeModelModal: React.FC<ThreeModelModalProps> = ({ product, lang, onClose }) => {
  const { isMobile } = useViewport();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);

  useEffect(() => {
    setActiveImgIdx(0);
  }, [product?.id]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el || !product) return;

    const w = el.clientWidth || 520;
    const h = el.clientHeight || 470;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 100);
    camera.position.set(0, 1.35, 6.4);
    camera.lookAt(0, 0.05, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2));
    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.touchAction = 'none';
    el.appendChild(renderer.domElement);

    // Exact remotion/three-model studio lighting + teal back light
    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const keyLight = new THREE.DirectionalLight('#fff4e2', 2.65);
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#ffffff', 0.65);
    fillLight.position.set(-4, 1.5, 2);
    scene.add(fillLight);

    const tealBackLight = new THREE.PointLight(TEAL, 65, 20);
    tealBackLight.position.set(-3.2, 2.5, -2.8);
    scene.add(tealBackLight);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const turntable = new THREE.Group();
    stageGroup.add(turntable);

    const ground = -1.12;

    // Exact remotion/three-model turntable base, outer teal ring, inner cream ring, and 8 tick marks
    const plinth = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 72),
      new THREE.MeshStandardMaterial({ color: '#17140f', roughness: 0.75, metalness: 0.2 }),
    );
    plinth.rotation.x = -Math.PI / 2;
    plinth.position.y = ground - 0.012;
    turntable.add(plinth);

    [2.1, 1.45].forEach((rad, i) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(rad - 0.014, rad, 96),
        new THREE.MeshBasicMaterial({
          color: i ? '#EBE2D2' : TEAL,
          transparent: true,
          opacity: i ? 0.16 : 0.78,
          side: THREE.DoubleSide,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = ground - 0.006 + i * 0.002;
      turntable.add(ring);
    });

    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const tick = new THREE.Mesh(
        new THREE.PlaneGeometry(0.22, 0.014),
        new THREE.MeshBasicMaterial({ color: '#EBE2D2', transparent: true, opacity: 0.24, side: THREE.DoubleSide }),
      );
      tick.rotation.set(-Math.PI / 2, 0, ang);
      tick.position.set(Math.cos(ang) * 1.78, ground - 0.004, -Math.sin(ang) * 1.78);
      turntable.add(tick);
    }

    // Two opposing clipping planes for wireframe -> real textured material vertical rise!
    const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), ground - 0.05); // real shaded below line
    const keepPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(ground - 0.05)); // clay + wireframe above line

    let modelHolder: THREE.Group | null = null;
    let clayObj: THREE.Object3D | null = null;
    let wireObj: THREE.Object3D | null = null;
    let modelHeight = 2.0;

    let alive = true;
    const loader = new GLTFLoader();
    loader.load(
      product.glbUrl,
      (gltf) => {
        if (!alive) return;
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const centre = box.getCenter(new THREE.Vector3());
        const scale = 2.85 / Math.max(size.x, size.y * 1.15, size.z, 1e-6);
        modelHeight = size.y * scale;

        const clayMat = new THREE.MeshStandardMaterial({
          color: '#3a342d',
          roughness: 0.88,
          metalness: 0.05,
          flatShading: true,
          clippingPlanes: [keepPlane],
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        });
        const wireMat = new THREE.MeshBasicMaterial({
          color: TEAL,
          wireframe: true,
          transparent: true,
          opacity: 0.92,
          clippingPlanes: [keepPlane],
        });

        const cloneWithMat = (fn: (m: THREE.Material) => THREE.Material) => {
          const o = root.clone(true);
          o.traverse((x) => {
            const mesh = x as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.material = Array.isArray(mesh.material) ? mesh.material.map(fn) : fn(mesh.material);
          });
          return o;
        };

        const shaded = cloneWithMat((m) => {
          const c = m.clone();
          c.clippingPlanes = [cutPlane];
          return c;
        });
        clayObj = cloneWithMat(() => clayMat);
        wireObj = cloneWithMat(() => wireMat);

        modelHolder = new THREE.Group();
        modelHolder.scale.setScalar(scale);
        modelHolder.position.set(
          -centre.x * scale,
          ground - (centre.y - size.y / 2) * scale,
          -centre.z * scale,
        );
        modelHolder.add(shaded, clayObj, wireObj);
        turntable.add(modelHolder);
      },
      undefined,
      (err) => {
        console.error('three-model GLB load error:', err);
      },
    );

    // Interactive 360° drag orbit
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let userYaw = 0;
    let userPitch = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      userYaw += (e.clientX - lastX) * 0.012;
      userPitch = THREE.MathUtils.clamp(userPitch + (e.clientY - lastY) * 0.008, -0.35, 0.45);
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };

    const onResize = () => {
      const nw = el.clientWidth || 520;
      const nh = el.clientHeight || 470;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('resize', onResize);

    // Timeline matching connect-ai-motion:
    // 0s -> 1.8s (45% of 4.0s reveal): glowing teal wireframe on matte clay
    // 1.8s -> 2.7s: material sweeps smoothly UP through wireframe (INOUT easing)
    // 2.7s+: full real PBR textured 3D model turning smoothly on studio turntable
    const startMs = performance.now();
    let rafId = 0;

    const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const sec = (now - startMs) / 1000;

      // Exact 45% shade cue on a 3.6s intro beat (1.62s -> 2.45s)
      const ksRaw = THREE.MathUtils.clamp((sec - 1.62) / 0.85, 0, 1);
      const ks = easeInOut(ksRaw);
      const line = ground - 0.04 + (modelHeight + 0.14) * ks;
      cutPlane.constant = line;
      keepPlane.constant = -line;

      if (clayObj && wireObj) {
        clayObj.visible = ks < 0.999;
        wireObj.visible = ks < 0.999;
      }

      const kIn = Math.min(1, sec / 1.1);
      turntable.rotation.y = sec * 0.34 - 0.35 + (1 - kIn) * 0.55 + userYaw;
      stageGroup.rotation.x = userPitch;

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentElement === el) el.removeChild(renderer.domElement);
    };
  }, [product]);

  if (!product) return null;
  const t = UI_TEXT[lang];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 75,
        background: 'rgba(6, 8, 9, 0.82)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: isMobile ? 'flex-end' : 'center',
        justifyContent: 'center',
        padding: isMobile ? '10px 10px calc(env(safe-area-inset-bottom, 0px) + 10px)' : 20,
      }}
      onClick={onClose}
    >
      <div
        className="glass-panel animate-fade-up"
        style={{
          width: 'min(980px, 100%)',
          maxHeight: '92dvh',
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          borderRadius: isMobile ? 22 : 24,
          boxShadow: '0 36px 90px rgba(0,0,0,0.75)',
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1.05fr 1fr',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left / Top: Clean 3D Product Turntable Stage (touch-action: none for smooth 360° finger orbit!) */}
        <div
          style={{
            position: 'relative',
            height: isMobile ? 'clamp(235px, 34dvh, 320px)' : 'auto',
            minHeight: isMobile ? 235 : 460,
            background: 'radial-gradient(circle at 38% 34%, rgba(215, 179, 108, 0.2) 0%, #17120e 56%, #0b0806 100%)',
            cursor: 'grab',
            touchAction: 'none',
          }}
        >
          <div ref={mountRef} style={{ width: '100%', height: '100%', minHeight: isMobile ? 235 : 460, touchAction: 'none' }} />

          {isMobile && (
            <button
              onClick={onClose}
              aria-label={t.close}
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                width: 36,
                height: 36,
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(14, 14, 14, 0.78)',
                color: '#fff6e8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>
          )}

          <div
            style={{
              position: 'absolute',
              bottom: 10,
              left: 14,
              right: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: isMobile ? 11 : 11.5,
              color: 'rgba(250, 244, 234, 0.76)',
              pointerEvents: 'none',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <RotateCw size={13} color={GOLD} /> {t.modelDragHint}
            </span>
          </div>
        </div>

        {/* Right / Bottom: Product Typography, Dual Photo Preview, Mani Note & Direct Purchase */}
        <div
          style={{
            padding: isMobile ? '18px 18px 20px' : '26px 28px 24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'linear-gradient(180deg, rgba(22,20,18,0.97) 0%, rgba(13,12,11,0.99) 100%)',
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  fontSize: 11,
                  letterSpacing: '0.18em',
                  color: GOLD,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                }}
              >
                {product.wing === 'beauty' ? t.wingBeauty : t.wingHealth} · {product.priceLabel}
              </span>
              {!isMobile && (
                <button
                  onClick={onClose}
                  aria-label={t.close}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    border: '1px solid rgba(255,255,255,0.2)',
                    background: 'rgba(255,255,255,0.06)',
                    color: '#fff6e8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <h2 style={{ fontSize: isMobile ? 22 : 28, fontWeight: 900, marginTop: isMobile ? 6 : 10, color: '#fff8ec', lineHeight: 1.24 }}>
              {product.name[lang]}
            </h2>
            <p style={{ fontSize: isMobile ? 12.5 : 13.5, color: '#e4c382', marginTop: 4, fontWeight: 600 }}>
              {product.subtitle[lang]}
            </p>

            <div style={{ height: 1, background: 'rgba(228,195,130,0.2)', margin: isMobile ? '12px 0' : '16px 0' }} />

            <p style={{ fontSize: isMobile ? 13 : 14, lineHeight: 1.68, color: 'rgba(250,244,234,0.88)' }}>
              {product.description[lang]}
            </p>

            {/* Dual image cross-view switcher when same-name product has 2 real photos (웨이크 클린자임) */}
            {product.images.length > 1 && (
              <div
                style={{
                  marginTop: 14,
                  padding: '10px 12px',
                  borderRadius: 14,
                  background: 'rgba(215, 179, 108, 0.1)',
                  border: '1px solid rgba(215, 179, 108, 0.34)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img
                    src={product.images[activeImgIdx]}
                    alt={product.name[lang]}
                    style={{ width: 58, height: 46, objectFit: 'contain', background: 'rgba(255,255,255,0.06)', borderRadius: 8, padding: 3 }}
                  />
                  <div style={{ fontSize: 12, color: '#f1d9a6', fontWeight: 600 }}>
                    <Layers size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    제품 이미지 보기
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 5 }}>
                  {product.images.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImgIdx(i)}
                      style={{
                        padding: '4px 9px',
                        borderRadius: 999,
                        border: '1px solid rgba(215,179,108,0.55)',
                        background: activeImgIdx === i ? GOLD : 'transparent',
                        color: activeImgIdx === i ? '#1a120a' : '#f3e2bd',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      #{i + 1}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Grape Fairy Mani Docent Note */}
            <div
              style={{
                marginTop: 16,
                padding: '12px 14px',
                borderRadius: 14,
                background: 'rgba(141, 27, 52, 0.24)',
                border: '1px solid rgba(228, 195, 130, 0.32)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <img
                src="./mascot/mani_cheer.png"
                alt="Mani"
                style={{ width: 50, height: 50, objectFit: 'contain', flexShrink: 0 }}
              />
              <div>
                <div style={{ fontSize: 11, color: '#f5d696', fontWeight: 700, marginBottom: 2 }}>
                  🍇 {t.maniName}
                </div>
                <div style={{ fontSize: 12.6, lineHeight: 1.5, color: '#fdf5e8' }}>
                  “{product.fairyNote[lang]}”
                </div>
              </div>
            </div>
          </div>

          {/* Direct Purchase Link -> wakekor.co.kr */}
          <div style={{ marginTop: 20 }}>
            <a
              href={product.purchaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pulse-gold"
              style={{
                width: '100%',
                padding: '14px 20px',
                borderRadius: 14,
                background: 'linear-gradient(135deg, #a61c38 0%, #7d142a 100%)',
                border: '1px solid rgba(245, 214, 150, 0.72)',
                color: '#fff8ec',
                textDecoration: 'none',
                fontSize: 15,
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 9,
                boxShadow: '0 12px 30px rgba(141, 27, 52, 0.45)',
              }}
            >
              <ShoppingBag size={18} />
              <span>{t.buyNow}</span>
              <ExternalLink size={15} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
