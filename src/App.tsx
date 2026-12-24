import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  ArrowLeft,
  Globe,
  ShoppingBag,
  Sparkles,
  ExternalLink,
  Leaf,
  Sparkle,
  FastForward,
  Music,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ACADEMY_ITEMS,
  LangCode,
  LANGUAGES,
  OFFICIAL_SHOP_URL,
  OfficialScreenItem,
  PRODUCTS,
  ProductItem,
  RoomId,
  ShowroomWing,
  UI_TEXT,
} from './data/content';
import { Wake3DWorld } from './three/Wake3DWorld';
import { useManiDocent } from './hooks/useManiDocent';
import { useViewport } from './hooks/useViewport';
import { ThreeModelModal } from './components/ThreeModelModal';
import { ManiDocentWidget } from './components/ManiDocentWidget';
import { EmptyingQuote } from './components/EmptyingQuote';

type IntroStage = 'video' | 'choreo' | 'done';

// Module-level BGM singleton so React StrictMode NEVER creates two overlapping background music tracks!
let SHARED_BGM_AUDIO: HTMLAudioElement | null = null;
function getSharedBgm(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!SHARED_BGM_AUDIO) {
    SHARED_BGM_AUDIO = new Audio('./audio/bgm/morning_canopy.mp3');
    SHARED_BGM_AUDIO.loop = true;
    SHARED_BGM_AUDIO.preload = 'auto';
    SHARED_BGM_AUDIO.volume = 0.26;
  }
  return SHARED_BGM_AUDIO;
}

export function App() {
  const { isMobile } = useViewport();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<Wake3DWorld | null>(null);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const initialParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const paramRoom = initialParams.get('room') as RoomId | null;
  const paramProduct = initialParams.get('product');
  const paramStage = initialParams.get('stage') as IntroStage | null;
  const validRooms: RoomId[] = ['wellness', 'gallery', 'showroom', 'academy', 'emptying'];
  const startRoom: RoomId = paramRoom && validRooms.includes(paramRoom) ? paramRoom : 'wellness';

  const [introStage, setIntroStage] = useState<IntroStage>(
    paramStage ? paramStage : paramRoom ? 'done' : 'video',
  );
  const [room, setRoom] = useState<RoomId>(startRoom);
  const [showroomWing, setShowroomWing] = useState<ShowroomWing>('all');
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [liftedProductId, setLiftedProductId] = useState<string | null>(null);
  const [lang, setLang] = useState<LangCode>('ko');
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(
    paramProduct ? PRODUCTS.find((p) => p.id === paramProduct) || null : null,
  );
  const [selectedAcademyId, setSelectedAcademyId] = useState<string | null>(null);
  const [stageSoundOn, setStageSoundOn] = useState(true);
  const [bgmOn, setBgmOn] = useState(true);
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const bgmOnRef = useRef(true);
  bgmOnRef.current = bgmOn;

  const t = UI_TEXT[lang];
  const isInteractive = introStage === 'done';

  const navigateToRoom = useCallback((nextRoom: RoomId) => {
    setSelectedProduct(null);
    setLiftedProductId(null);
    setSelectedAcademyId(null);
    const enableStageAudio = nextRoom === 'academy';
    setStageSoundOn(enableStageAudio);
    setShowroomWing('all');
    setRoom(nextRoom);
    worldRef.current?.setAcademyVideoMuted(!enableStageAudio);
    worldRef.current?.enterRoom(nextRoom, true, false);
  }, []);

  const openProductById = useCallback((productId: string) => {
    const prod = PRODUCTS.find((p) => p.id === productId) || null;
    if (prod) {
      setShowroomWing(prod.wing);
      worldRef.current?.walkToProduct(prod.id, prod.wing);
      setSelectedProduct(prod);
    }
  }, []);

  const mani = useManiDocent({
    lang,
    onNavigateRoom: navigateToRoom,
    onSelectProduct: openProductById,
    onChangeLang: setLang,
  });

  const handleSelectScreenRef = useRef<(item: OfficialScreenItem) => void>(() => {});
  handleSelectScreenRef.current = (screenItem: OfficialScreenItem) => {
    // Clicking an overhead product image glides straight to that product's mahogany table (no modal popup until clicked on table!)
    setShowroomWing(screenItem.wing);
    setSelectedProduct(null);
    worldRef.current?.walkToProduct(screenItem.linkedProductId, screenItem.wing);
  };

  // Mount TRUE 3D Walkable Three.js World once!
  useEffect(() => {
    if (!mountRef.current) return;
    const world = new Wake3DWorld(
      mountRef.current,
      {
        onSelectRoom: (r) => {
          setRoom(r);
          setSelectedProduct(null);
          setLiftedProductId(null);
          setSelectedAcademyId(null);
          setStageSoundOn(r === 'academy');
          setShowroomWing('all');
          world.enterRoom(r, true, false);
        },
        onSelectProduct: (id) => {
          const prod = PRODUCTS.find((p) => p.id === id) || null;
          if (prod) {
            setSelectedProduct(prod);
            if (prod.isPedestalFeatured) mani.speakProduct(prod.id, lang, true);
            else mani.speakCSKey('product', prod.fairyNote[lang], lang, true);
          }
        },
        onSelectScreenItem: (item) => handleSelectScreenRef.current(item),
        onLiftedProductChange: (pid) => setLiftedProductId(pid),
        onHoverLabel: (lbl) => setHoverLabel(lbl),
        onChoreographyDone: () => setIntroStage('done'),
      },
      'ko',
    );
    worldRef.current = world;
    if (paramStage === 'choreo') {
      world.startOpeningWalkChoreography();
    } else if (paramRoom) {
      world.enterRoom(startRoom, true, false);
    }
    return () => {
      world.dispose();
      worldRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    worldRef.current?.setLanguage(lang);
  }, [lang]);

  // Continuous ambient BGM (Morning_Canopy) using module singleton so StrictMode NEVER doubles BGM
  useEffect(() => {
    const audio = getSharedBgm();
    if (!audio) return;
    bgmRef.current = audio;

    const tryStart = () => {
      if (!bgmOnRef.current || !audio.paused) return;
      audio.play().catch(() => {
        // Unlocks cleanly on first user interaction
      });
    };

    tryStart();
    const onFirstGesture = () => {
      tryStart();
      if (!audio.paused) {
        window.removeEventListener('pointerdown', onFirstGesture);
        window.removeEventListener('keydown', onFirstGesture);
      }
    };
    window.addEventListener('pointerdown', onFirstGesture);
    window.addEventListener('keydown', onFirstGesture);

    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  // Toggle BGM play/pause
  useEffect(() => {
    const audio = bgmRef.current;
    if (!audio) return;
    if (bgmOn) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [bgmOn]);

  // Smooth volume ducking so Mani's voice, microphone & Academy stage audio stay crystal clear over BGM
  useEffect(() => {
    const audio = bgmRef.current;
    if (!audio) return;
    const targetVol = mani.listening ? 0.02 : mani.isPlaying || (room === 'academy' && stageSoundOn) ? 0.07 : 0.26;
    let raf = 0;
    const step = () => {
      const diff = targetVol - audio.volume;
      if (Math.abs(diff) < 0.005) {
        audio.volume = targetVol;
        return;
      }
      audio.volume = Math.max(0, Math.min(1, audio.volume + diff * 0.12));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [mani.isPlaying, mani.listening, room, stageSoundOn]);

  useEffect(() => {
    if (!isInteractive) return;
    // Slight defer lets React StrictMode's immediate unmount cancel Pass 1 cleanly so Mani NEVER double-speaks!
    const timer = window.setTimeout(() => {
      mani.speakRoom(room, lang);
    }, 90);
    return () => {
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, lang, isInteractive]);

  const bgmLabel =
    lang === 'ko' ? '배경음악' : lang === 'ja' ? 'BGM' : lang === 'zh-TW' ? '背景音樂' : 'Music';

  const handleVideoEndOrSkip = () => {
    if (bgmOn && bgmRef.current?.paused) {
      bgmRef.current.play().catch(() => {});
    }
    setIntroStage('choreo');
    setRoom('wellness');
    worldRef.current?.startOpeningWalkChoreography();
  };

  const shortLangMap: Record<LangCode, string> = { ko: 'KR', en: 'EN', ja: 'JP', 'zh-TW': 'TW' };

  return (
    <div style={{ position: 'fixed', inset: 0, height: '100dvh', overflow: 'hidden', background: '#080908' }}>
      {/* TRUE REAL-TIME 3D THREE.JS WALKABLE CANVAS */}
      <div ref={mountRef} style={{ position: 'fixed', inset: 0, touchAction: 'none' }} />
      <div className="lux-vignette" />

      {/* STAGE 1: Blender Opening Video (wake-opening.mp4) */}
      {introStage === 'video' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 92,
            background: '#050606',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <video
            src="./video/wake-opening.mp4"
            autoPlay
            muted
            playsInline
            onEnded={handleVideoEndOrSkip}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(0,0,0,0.34) 0%, transparent 45%, rgba(0,0,0,0.66) 100%)',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: isMobile ? 'calc(env(safe-area-inset-top, 0px) + 18px)' : 26,
              left: isMobile ? 18 : 32,
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: isMobile ? 22 : 30,
                fontWeight: 700,
                letterSpacing: '0.2em',
                color: '#f4d698',
              }}
            >
              WAKE Korea
            </span>
          </div>

          <button
            onClick={() => setBgmOn((v) => !v)}
            className="glass-panel"
            style={{
              position: 'absolute',
              bottom: isMobile ? 'calc(env(safe-area-inset-bottom, 0px) + 22px)' : 36,
              left: isMobile ? 16 : 36,
              padding: isMobile ? '10px 14px' : '10px 16px',
              borderRadius: 999,
              color: bgmOn ? '#f4d698' : 'rgba(255,246,230,0.6)',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {bgmOn ? <Music size={14} /> : <VolumeX size={14} />}
            <span>{bgmLabel}</span>
          </button>

          <button
            onClick={handleVideoEndOrSkip}
            className="pulse-gold lux-cta"
            style={{
              position: 'absolute',
              bottom: isMobile ? 'calc(env(safe-area-inset-bottom, 0px) + 22px)' : 36,
              right: isMobile ? 16 : 36,
              padding: isMobile ? '11px 20px' : '13px 26px',
              borderRadius: 999,
              border: '1px solid rgba(244, 214, 152, 0.78)',
              background: 'rgba(18, 16, 14, 0.78)',
              backdropFilter: 'blur(12px)',
              color: '#fff6e6',
              fontSize: isMobile ? 13.5 : 14,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
            }}
          >
            <Play size={15} fill="#f4d698" color="#f4d698" />
            <span>{t.skipOpening}</span>
          </button>
        </div>
      )}

      {/* STAGE 2: Smooth Cross-Dissolve into Wellness Lounge */}
      {introStage === 'choreo' && (
        <button
          onClick={() => worldRef.current?.skipChoreographyToDoorView()}
          className="glass-panel"
          style={{
            position: 'fixed',
            top: isMobile ? 'calc(env(safe-area-inset-top, 0px) + 16px)' : undefined,
            bottom: isMobile ? undefined : 34,
            right: isMobile ? 14 : 34,
            zIndex: 40,
            padding: '9px 15px',
            borderRadius: 999,
            color: '#f4d698',
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <FastForward size={14} />
          <span>{lang === 'ko' ? '건너뛰기' : lang === 'ja' ? 'スキップ' : lang === 'zh-TW' ? '略過' : 'Skip'}</span>
        </button>
      )}

      {/* Always-Visible Prominent "WAKE Korea 입장하기" CTA in Wellness Lounge (PC + Mobile optimized!) */}
      {room === 'wellness' && introStage !== 'video' && (
        <div
          style={
            isMobile
              ? {
                  position: 'fixed',
                  bottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)',
                  left: 14,
                  right: 92,
                  zIndex: 35,
                  display: 'flex',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }
              : {
                  position: 'fixed',
                  bottom: 42,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 35,
                  pointerEvents: 'none',
                }
          }
        >
          <button
            onClick={() => worldRef.current?.enterWellnessDoor()}
            className="pulse-gold lux-cta"
            style={{
              pointerEvents: 'auto',
              padding: isMobile ? '12px 20px' : '14px 28px',
              borderRadius: 999,
              border: '1.5px solid rgba(244, 214, 152, 0.92)',
              background: 'rgba(18, 14, 10, 0.86)',
              backdropFilter: 'blur(16px)',
              color: '#fff8ec',
              fontSize: isMobile ? 14 : 15.5,
              fontWeight: 800,
              letterSpacing: '0.02em',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              whiteSpace: 'nowrap',
              boxShadow: '0 10px 32px rgba(0, 0, 0, 0.55), 0 0 24px rgba(244, 214, 152, 0.28)',
            }}
          >
            <Sparkles size={isMobile ? 15 : 17} color="#f7dba0" />
            <span>{t.doorCta}</span>
          </button>
        </div>
      )}

      {/* Top Glass Header (Ultra-compact 1-row app bar on Mobile, full luxury bar on PC!) */}
      {isInteractive && (
        <header
          style={{
            position: 'fixed',
            top: isMobile ? 'calc(env(safe-area-inset-top, 0px) + 8px)' : 14,
            left: isMobile ? 10 : 18,
            right: isMobile ? 10 : 18,
            zIndex: 38,
            display: 'flex',
            flexWrap: isMobile ? 'nowrap' : 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: isMobile ? 6 : 10,
            pointerEvents: 'none',
          }}
        >
          {isMobile ? (
            <>
              <div
                className="glass-panel"
                style={{
                  pointerEvents: 'auto',
                  padding: '6px 10px',
                  borderRadius: 999,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  minWidth: 0,
                  maxWidth: 'calc(100vw - 178px)',
                }}
              >
                {room !== 'wellness' && (
                  <button
                    onClick={() => navigateToRoom(room === 'gallery' ? 'wellness' : 'gallery')}
                    aria-label={room === 'gallery' ? t.backToWellness : t.backToGallery}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      border: '1px solid rgba(228,195,130,0.4)',
                      background: 'rgba(228,195,130,0.14)',
                      color: '#fff4df',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <ArrowLeft size={13} />
                  </button>
                )}
                <button
                  onClick={() => navigateToRoom('wellness')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#f2d291',
                    fontFamily: 'var(--font-serif)',
                    fontSize: 15,
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  WAKE
                </button>
                <div style={{ width: 1, height: 14, background: 'rgba(228,195,130,0.32)', flexShrink: 0 }} />
                <span
                  className="lux-title"
                  style={{
                    fontSize: 13.5,
                    color: '#f6e6c4',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {t.rooms[room].title}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 5, pointerEvents: 'auto', flexShrink: 0, position: 'relative' }}>
                <a
                  href={OFFICIAL_SHOP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-panel"
                  aria-label={t.officialMall}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    color: '#f5d696',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textDecoration: 'none',
                  }}
                >
                  <ShoppingBag size={14} />
                </a>

                <button
                  onClick={() => setBgmOn((v) => !v)}
                  className="glass-panel"
                  aria-label={bgmLabel}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    color: bgmOn ? '#f5d696' : 'rgba(239,229,212,0.48)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  {bgmOn ? <Music size={14} /> : <VolumeX size={14} />}
                </button>

                <button
                  onClick={() => {
                    mani.stopAudio();
                    setIntroStage('video');
                  }}
                  className="glass-panel"
                  aria-label={t.replayOpening}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    color: '#efe5d4',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Play size={13} />
                </button>

                <button
                  onClick={() => setLangMenuOpen((v) => !v)}
                  className="glass-panel"
                  style={{
                    height: 34,
                    padding: '0 9px',
                    borderRadius: 999,
                    color: '#f5d696',
                    fontSize: 11,
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer',
                  }}
                >
                  <Globe size={12} color="#e4c382" />
                  <span>{shortLangMap[lang]}</span>
                </button>

                {langMenuOpen && (
                  <div
                    className="glass-panel animate-fade-up"
                    style={{
                      position: 'absolute',
                      top: 40,
                      right: 0,
                      padding: 6,
                      borderRadius: 14,
                      background: 'rgba(16, 15, 14, 0.96)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      minWidth: 108,
                      boxShadow: '0 14px 36px rgba(0,0,0,0.65)',
                    }}
                  >
                    {LANGUAGES.map((item) => (
                      <button
                        key={item.code}
                        onClick={() => {
                          setLang(item.code);
                          setLangMenuOpen(false);
                        }}
                        style={{
                          padding: '7px 12px',
                          borderRadius: 10,
                          border: 'none',
                          textAlign: 'left',
                          background: lang === item.code ? '#e4c382' : 'transparent',
                          color: lang === item.code ? '#16120e' : '#f3ebdd',
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <div
                className="glass-panel"
                style={{
                  pointerEvents: 'auto',
                  padding: '8px 16px',
                  borderRadius: 16,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 13,
                }}
              >
                <button
                  onClick={() => navigateToRoom('wellness')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#f2d291',
                    fontFamily: 'var(--font-serif)',
                    fontSize: 22,
                    fontWeight: 700,
                    letterSpacing: '0.16em',
                    cursor: 'pointer',
                  }}
                >
                  {t.brand}
                </button>
                <div style={{ width: 1, height: 22, background: 'rgba(228,195,130,0.3)' }} />
                <div>
                  <div className="lux-title" style={{ fontSize: 16.5, color: '#f6e6c4' }}>{t.rooms[room].title}</div>
                  <div style={{ fontSize: 11, color: 'rgba(236, 214, 170, 0.78)', letterSpacing: '0.04em' }}>{t.rooms[room].subtitle}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 7, pointerEvents: 'auto', flexWrap: 'wrap' }}>
                {room !== 'wellness' && (
                  <button
                    onClick={() => navigateToRoom(room === 'gallery' ? 'wellness' : 'gallery')}
                    className="glass-panel"
                    style={{
                      padding: '8px 13px',
                      borderRadius: 999,
                      color: '#fff4df',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <ArrowLeft size={14} />
                    <span>{room === 'gallery' ? t.backToWellness : t.backToGallery}</span>
                  </button>
                )}

                <a
                  href={OFFICIAL_SHOP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-panel"
                  style={{
                    padding: '8px 13px',
                    borderRadius: 999,
                    color: '#f5d696',
                    fontSize: 12,
                    fontWeight: 700,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <ShoppingBag size={13} />
                  <span>{t.officialMall}</span>
                  <ExternalLink size={12} />
                </a>

                <button
                  onClick={() => setBgmOn((v) => !v)}
                  className="glass-panel"
                  title={bgmLabel}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 999,
                    color: bgmOn ? '#f5d696' : 'rgba(239,229,212,0.52)',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  {bgmOn ? <Music size={13} /> : <VolumeX size={13} />}
                  <span>{bgmLabel}</span>
                </button>

                <button
                  onClick={() => {
                    mani.stopAudio();
                    setIntroStage('video');
                  }}
                  className="glass-panel"
                  style={{
                    padding: '8px 12px',
                    borderRadius: 999,
                    color: '#efe5d4',
                    fontSize: 11.5,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Play size={12} />
                  <span>{t.replayOpening}</span>
                </button>

                <div className="glass-panel" style={{ padding: 3, borderRadius: 999, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                  <Globe size={13} color="#e4c382" style={{ marginLeft: 7, marginRight: 3 }} />
                  {LANGUAGES.map((item) => (
                    <button
                      key={item.code}
                      onClick={() => setLang(item.code)}
                      style={{
                        padding: '4px 9px',
                        borderRadius: 999,
                        border: 'none',
                        background: lang === item.code ? '#e4c382' : 'transparent',
                        color: lang === item.code ? '#16120e' : '#f3ebdd',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </header>
      )}

      {/* Center Hover Tooltip for 3D Objects / Moving Floating Screens (Desktop mouse only; avoid duplicating wellness CTA) */}
      {isInteractive && !isMobile && hoverLabel && !selectedProduct && !(room === 'wellness' && hoverLabel === t.doorCta) && (
        <div
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -150%)',
            zIndex: 30,
            pointerEvents: 'none',
            padding: '8px 18px',
            borderRadius: 999,
            background: 'linear-gradient(160deg, rgba(40, 29, 22, 0.92), rgba(15, 11, 9, 0.94))',
            border: '1px solid rgba(236, 205, 146, 0.8)',
            color: '#fff8ec',
            fontSize: 13.5,
            fontWeight: 700,
            boxShadow: '0 8px 26px rgba(0,0,0,0.48)',
          }}
        >
          ✨ {hoverLabel}
        </div>
      )}

      {/* Bottom-Left Customer Controls per Room (clean horizontal bar on Mobile, stopping clear of Mani!) */}
      {isInteractive && room !== 'wellness' && room !== 'academy' && (
        <div
          className="no-scrollbar"
          style={{
            position: 'fixed',
            bottom: isMobile ? 'calc(env(safe-area-inset-bottom, 0px) + 14px)' : 20,
            left: isMobile ? 12 : 20,
            right: isMobile ? 92 : undefined,
            zIndex: 30,
            display: 'flex',
            flexDirection: 'row',
            overflowX: isMobile ? 'auto' : 'visible',
            gap: 8,
          }}
        >
          {room === 'gallery' && (
            <div style={{ display: 'flex', flexWrap: isMobile ? 'nowrap' : 'wrap', gap: isMobile ? 6 : 8 }}>
              {t.categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => navigateToRoom(cat.id)}
                  className="glass-panel"
                  style={{
                    padding: isMobile ? '9px 13px' : '9px 15px',
                    borderRadius: 999,
                    color: '#fff6e8',
                    fontSize: isMobile ? 12 : 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {cat.title}
                </button>
              ))}
            </div>
          )}

          {room === 'showroom' && (
            <div className="glass-panel" style={{ padding: 4, borderRadius: 999, display: 'inline-flex', gap: 3, flexShrink: 0 }}>
              <button
                onClick={() => {
                  setShowroomWing('all');
                  worldRef.current?.setShowroomWing('all');
                }}
                style={{
                  padding: isMobile ? '7px 11px' : '7px 14px',
                  borderRadius: 999,
                  border: 'none',
                  background: showroomWing === 'all' ? 'linear-gradient(180deg, #f3dcaa, #c99d55)' : 'transparent',
                  color: showroomWing === 'all' ? '#16120e' : '#faf2e4',
                  fontSize: isMobile ? 11.5 : 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {t.wingAll}
              </button>
              <button
                onClick={() => {
                  setShowroomWing('health');
                  worldRef.current?.setShowroomWing('health');
                }}
                style={{
                  padding: isMobile ? '7px 11px' : '7px 14px',
                  borderRadius: 999,
                  border: 'none',
                  background: showroomWing === 'health' ? 'linear-gradient(180deg, #d3dcb6, #a9b98a)' : 'transparent',
                  color: showroomWing === 'health' ? '#1c2216' : '#e3ead2',
                  fontSize: isMobile ? 11.5 : 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  whiteSpace: 'nowrap',
                }}
              >
                <Leaf size={12} />
                <span>{t.wingHealth}</span>
              </button>
              <button
                onClick={() => {
                  setShowroomWing('beauty');
                  worldRef.current?.setShowroomWing('beauty');
                }}
                style={{
                  padding: isMobile ? '7px 11px' : '7px 14px',
                  borderRadius: 999,
                  border: 'none',
                  background: showroomWing === 'beauty' ? 'linear-gradient(180deg, #f2cfc0, #d39f8b)' : 'transparent',
                  color: showroomWing === 'beauty' ? '#2a1610' : '#f7e2d9',
                  fontSize: isMobile ? 11.5 : 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  whiteSpace: 'nowrap',
                }}
              >
                <Sparkle size={12} />
                <span>{t.wingBeauty}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ROOM 4: BUSINESS ACADEMY — Live LED Stage Video Controls + Right-to-Left Marquee Below Screen */}
      {isInteractive && room === 'academy' && (
        <>
          {/* Clean stage playback shortcuts (horizontally scrollable single row on Mobile, clear of Mani!) */}
          <div
            className="no-scrollbar"
            style={{
              position: 'fixed',
              bottom: isMobile ? 'calc(env(safe-area-inset-bottom, 0px) + 14px)' : 20,
              left: isMobile ? 12 : 20,
              right: isMobile ? 92 : undefined,
              zIndex: 32,
              display: 'flex',
              gap: isMobile ? 6 : 8,
              flexWrap: isMobile ? 'nowrap' : 'wrap',
              overflowX: isMobile ? 'auto' : 'visible',
            }}
          >
            <button
              onClick={() => worldRef.current?.seekAcademyVideo(0)}
              className="glass-panel"
              style={{
                padding: isMobile ? '9px 12px' : '9px 15px',
                borderRadius: 999,
                color: '#fff6e8',
                fontSize: isMobile ? 11.5 : 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <Play size={12} color="#e4c382" />
              <span>{lang === 'ko' ? '브랜드·제품 영상' : lang === 'ja' ? 'ブランド・製品映像' : lang === 'zh-TW' ? '品牌與產品影片' : 'Brand & Products'}</span>
            </button>
            <button
              onClick={() => {
                mani.stopAudio();
                worldRef.current?.seekAcademyVideo(24.0);
                setStageSoundOn(true);
                worldRef.current?.setAcademyVideoMuted(false);
              }}
              className="pulse-gold"
              style={{
                padding: isMobile ? '9px 13px' : '9px 16px',
                borderRadius: 999,
                border: '1px solid rgba(244,214,152,0.82)',
                background: 'rgba(24, 18, 14, 0.84)',
                color: '#f7dba0',
                fontSize: isMobile ? 11.5 : 12,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <Sparkles size={12} color="#f7dba0" />
              <span>{lang === 'ko' ? '회장님 신년인사 축배' : lang === 'ja' ? '会長 新年挨拶・乾杯' : lang === 'zh-TW' ? '會長新年賀詞舉杯' : 'Chairman New Year Toast'}</span>
            </button>
            <button
              onClick={() => {
                const next = !stageSoundOn;
                setStageSoundOn(next);
                worldRef.current?.setAcademyVideoMuted(!next);
              }}
              className="glass-panel"
              style={{
                padding: isMobile ? '9px 11px' : '9px 14px',
                borderRadius: 999,
                color: stageSoundOn ? '#f5d696' : 'rgba(245,238,226,0.65)',
                fontSize: isMobile ? 11.5 : 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {stageSoundOn ? <Music size={12} /> : <VolumeX size={12} />}
              <span>{lang === 'ko' ? (stageSoundOn ? '소리 ON' : '소리 OFF') : stageSoundOn ? 'Sound ON' : 'Sound OFF'}</span>
            </button>
          </div>

          {/* Right-to-Left Large Marquee Categories positioned cleanly BELOW the LED cinema screen! */}
          <div
            style={{
              position: 'fixed',
              top: isMobile ? '61%' : '57.5%',
              left: 0,
              right: 0,
              zIndex: 24,
              overflow: 'hidden',
              padding: isMobile ? '7px 0' : '10px 0',
              background: 'linear-gradient(90deg, transparent, rgba(8,12,18,0.52) 16%, rgba(8,12,18,0.52) 84%, transparent)',
              borderTop: '1px solid rgba(244, 214, 152, 0.28)',
              borderBottom: '1px solid rgba(244, 214, 152, 0.28)',
            }}
          >
            <div className="academy-marquee-track">
              {[...ACADEMY_ITEMS, ...ACADEMY_ITEMS].map((item, idx) => (
                <button
                  key={`${item.id}-${idx}`}
                  onClick={() => {
                    setSelectedAcademyId(item.id);
                    mani.speakCSKey(item.csKey, item.detail[lang], lang, true);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: isMobile ? 'clamp(1.35rem, 6vw, 2.2rem)' : 'clamp(2.1rem, 4.4vw, 3.6rem)',
                    fontWeight: 900,
                    letterSpacing: '-0.02em',
                    color: selectedAcademyId === item.id ? '#ffe29e' : '#ffffff',
                    textShadow: '0 8px 28px rgba(0, 0, 0, 0.82), 0 0 24px rgba(244, 214, 152, 0.35)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: isMobile ? '2rem' : '3.2rem',
                  }}
                >
                  <span>{item.label[lang]}</span>
                  <span style={{ color: '#e4c382', fontSize: '0.45em' }}>✦</span>
                </button>
              ))}
            </div>
          </div>

          {selectedAcademyId && (
            <div
              className="glass-panel animate-fade-up"
              style={{
                position: 'fixed',
                bottom: isMobile ? 'calc(env(safe-area-inset-bottom, 0px) + 64px)' : 72,
                left: isMobile ? 12 : 20,
                right: isMobile ? 12 : undefined,
                zIndex: 34,
                maxWidth: isMobile ? undefined : 460,
                padding: isMobile ? '14px 16px' : '16px 20px',
                borderRadius: 18,
                background: 'rgba(14, 15, 14, 0.88)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ fontSize: 11, color: '#f2d291', fontWeight: 800, letterSpacing: '0.14em' }}>
                  WAKE BUSINESS ACADEMY
                </div>
                <button
                  onClick={() => setSelectedAcademyId(null)}
                  aria-label={t.close}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'rgba(255,248,236,0.75)',
                    cursor: 'pointer',
                    padding: 2,
                  }}
                >
                  <X size={15} />
                </button>
              </div>
              <div style={{ fontSize: isMobile ? 17 : 20, fontWeight: 800, marginTop: 4, color: '#fff8ec' }}>
                {ACADEMY_ITEMS.find((a) => a.id === selectedAcademyId)?.label[lang]}
              </div>
              <p style={{ fontSize: isMobile ? 12.8 : 13.5, lineHeight: 1.62, color: 'rgba(250,244,234,0.9)', marginTop: 7 }}>
                {ACADEMY_ITEMS.find((a) => a.id === selectedAcademyId)?.detail[lang]}
              </p>
            </div>
          )}
        </>
      )}

      {/* Lifted 3D Product Floating Controls (after 1st click/tap on table product) */}
      {isInteractive && room === 'showroom' && liftedProductId && !selectedProduct && (
        <div
          style={
            isMobile
              ? {
                  position: 'fixed',
                  bottom: 'calc(env(safe-area-inset-bottom, 0px) + 66px)',
                  left: 12,
                  right: 12,
                  zIndex: 34,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                }
              : {
                  position: 'fixed',
                  bottom: 24,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 34,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                }
          }
        >
          <div
            className="glass-panel"
            style={{
              padding: isMobile ? '7px 14px' : '8px 18px',
              borderRadius: 999,
              fontSize: isMobile ? 11.5 : 12.5,
              color: '#fff6e6',
              fontWeight: 600,
              textAlign: 'center',
              maxWidth: '100%',
            }}
          >
            ✨ {PRODUCTS.find((p) => p.id === liftedProductId)?.name[lang]} · {t.liftedHint}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              onClick={() => worldRef.current?.inspectLiftedProductDetails()}
              className="pulse-gold"
              style={{
                padding: '9px 18px',
                borderRadius: 999,
                border: '1px solid rgba(244,214,152,0.85)',
                background: 'linear-gradient(135deg, #9d1e38, #6e1226)',
                color: '#fff8ec',
                fontSize: 12.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {t.liftedDetailsBtn}
            </button>
            <button
              onClick={() => worldRef.current?.putDownLiftedProduct()}
              className="glass-panel"
              style={{
                padding: '9px 16px',
                borderRadius: 999,
                color: '#f4d698',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t.liftedPutDownBtn}
            </button>
          </div>
        </div>
      )}

      {/* ROOM 5: EMPTYING PROGRAM — 3-Line Flowing Quote (L->R, R->L, L->R converging to center) */}
      {isInteractive && room === 'emptying' && (
        <EmptyingQuote lines={t.emptyingQuoteLines} hi={t.emptyingQuoteHi} lang={lang} />
      )}

      {/* Exact WineKorea Grape Fairy Mani Docent */}
      {isInteractive && (
        <ManiDocentWidget
          lang={lang}
          room={room}
          pose={mani.pose}
          voiceOn={mani.voiceOn}
          isPlaying={mani.isPlaying}
          bubbleText={mani.bubbleText}
          listening={mani.listening}
          sttStatus={mani.sttStatus}
          messages={mani.messages}
          onChangeLang={setLang}
          onToggleVoice={() => {
            if (mani.voiceOn) {
              mani.stopAudio();
              mani.setVoiceOn(false);
            } else {
              mani.setVoiceOn(true);
              mani.speakRoom(room, lang, true);
            }
          }}
          onReplayRoomVoice={() => {
            if (mani.isPlaying) {
              mani.stopAudio();
              mani.setPose('idle');
            } else {
              mani.setVoiceOn(true);
              mani.speakRoom(room, lang, true);
            }
          }}
          onToggleMic={() => void mani.toggleMic()}
          onSubmitQuestion={mani.answerQuestion}
          onNavigateRoom={navigateToRoom}
          onSelectProduct={openProductById}
        />
      )}

      {/* Zero-Hand remotion/three-model 3D GLB Turntable Viewer + Direct wakekor.co.kr Purchase */}
      <ThreeModelModal product={selectedProduct} lang={lang} onClose={() => setSelectedProduct(null)} />
    </div>
  );
}
export default App;
