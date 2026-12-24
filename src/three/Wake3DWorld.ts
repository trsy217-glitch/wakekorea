import * as THREE from 'three';
import {
  LangCode,
  OfficialScreenItem,
  PRODUCTS,
  RoomId,
  ShowroomWing,
  THREE_SCREEN_ITEMS,
  UI_TEXT,
} from '../data/content';
import {
  createContactShadowTex,
  createOakTex,
  createPlaqueTex,
  createSoftGlowTex,
  createWingBannerTex,
} from './procTextures';
import { buildPalaceShowroom, PedestalSpinnerEntry, SHOWROOM_SLOTS } from './buildPalaceShowroom';

export interface Wake3DCallbacks {
  onSelectRoom: (room: RoomId) => void;
  onSelectProduct: (productId: string) => void;
  onSelectScreenItem: (item: OfficialScreenItem) => void;
  onLiftedProductChange: (productId: string | null) => void;
  onHoverLabel: (label: string | null) => void;
  onChoreographyDone: () => void;
}

interface ClickTarget {
  mesh: THREE.Object3D;
  room: RoomId;
  kind: 'door' | 'portal' | 'product' | 'screen' | 'exit';
  id: string;
  label: string;
  screenItem?: OfficialScreenItem;
  hoverRing?: THREE.Mesh;
}

interface FloatingScreenEntry {
  item: OfficialScreenItem;
  group: THREE.Group;
  along: number;
  frameMat: THREE.MeshBasicMaterial;
  imgMat: THREE.MeshBasicMaterial;
  imgMesh: THREE.Mesh;
}

interface DirectionalRoomSpec {
  front: string;
  left: string;
  right: string;
  back: string;
  floorMat: THREE.Material;
  ceilMat: THREE.Material;
  makeFrontTransparent?: boolean;
}

// Exact connect-ai-motion "remotion/three-screens" staggered Z-depths & vertical offsets (1.5x larger panels!)
const SCREEN_DEPTH = [0, -0.82, -0.26, -1.02, -0.15, -0.74];
const SCREEN_OFF = [0.09, -0.12, 0.11, -0.09, 0.1, -0.1];
const SCREEN_STEP = 1.98;

// Photorealistic 3D Room Enclosure Dimensions (FOV 46째, 16:9 exact match at Z = -10.0m)
const EYE_Y = 1.62;
const STAGE_Z = -10.0;
const STAGE_H = 8.95;
const STAGE_W = (STAGE_H * 16) / 9; // ~15.91 m
const ROOM_DEPTH = 16.0;
const BARREL_R = 14.0;
const BARREL_H = 15.8;

/** Ray-locked world Y of the travertine stone terrace in wellness_pano360.jpg at walking depth z (keeps soles on the stone). */
function wellnessStoneY(z: number): number {
  const d = Math.abs(z);
  const t = THREE.MathUtils.clamp((d - 8.4) / 2.0, 0, 1);
  const vTarget = THREE.MathUtils.lerp(0.84, 0.817, t);
  return EYE_Y - (vTarget - 0.5) * BARREL_H * (d / BARREL_R);
}

interface WomanWaypoint {
  p: THREE.Vector3;
  pauseAfter?: number;
  sip?: boolean;
  faceAfter?: 1 | -1;
}

const DOOR_STOP_Z = -10.15;
// Photoreal woman sprite sheet v2 (all frames share one bottom-aligned canvas): width / height
const WOMAN_ASPECT = 240 / 612;
// Opening (first oak-barrel room) placement: depth, on-screen height and the floor line in opening_end.png
const OPEN_Z = -7.0;
const OPEN_H = 2.5;
const OPEN_FLOOR_Y = EYE_Y - 0.37 * (2 * 7.0 * Math.tan(THREE.MathUtils.degToRad(23)));
const OPEN_START_X = -1.6;
const OPEN_END_X = 4.8;
// Choreography timeline in the first oak-barrel room (seconds)
const CH_FADE_IN = 0.7;
const CH_SIP_END = 3.9;
const CH_IDLE_END = 4.4;
const CH_WALK_END = 7.6;
const CH_DISSOLVE_START = 6.3;

function uvToStage(u: number, v: number, zOffset = 0.35): THREE.Vector3 {
  const z = STAGE_Z + zOffset;
  const k = Math.abs(z) / Math.abs(STAGE_Z);
  return new THREE.Vector3((u - 0.5) * STAGE_W * k, EYE_Y + (0.5 - v) * STAGE_H * k, z);
}

/**
 * WAKE Korea Photorealistic 360째 3D Walkable Engine (v5):
 * 1. Dedicated Front / Left / Right / Back photorealistic architectural views + real textured 3D floors & ceilings
 *    in ALL 5 spaces (Showroom, Academy, Emptying, Wellness, Gallery) ??zero 4-wall copy-paste!
 * 2. Showroom: Clean empty-floor palace + 5 REAL solid 3D dark-mahogany brass-trimmed pedestals physically
 *    standing on the marble floor with every .glb product physically seated on top (zero floating from any angle!),
 *    CleanZyme floating 2nd image removed, plus background-free floating 3D remotion/three-screens frames overhead.
 * 3. Wellness Lounge: Clean empty oak-barrel lounge + REAL animated photorealistic woman (side & rear walk sprites)
 *    who walks automatically from opening -> lounge -> WAKE Korea door AND walks anywhere you click with the mouse!
 */
export class Wake3DWorld {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private cb: Wake3DCallbacks;
  private texLoader = new THREE.TextureLoader();

  private roomGroups: Record<RoomId, THREE.Group>;
  private roomBounds: Record<RoomId, [number, number, number, number]>;
  private currentRoom: RoomId = 'wellness';
  private lang: LangCode = 'ko';

  // True 3D First-Person Walk & Look state
  private fpPos = new THREE.Vector3(0, 0, 0);
  private fpTarget: THREE.Vector3 | null = null;
  private fpYaw = 0;
  private fpPitch = 0;
  private smoothPos = new THREE.Vector3(0, EYE_Y, 0);
  private smoothYaw = 0;
  private smoothPitch = 0;
  private keys = new Set<string>();
  private dragState: {
    x: number;
    y: number;
    yaw: number;
    pitch: number;
    liftRotX: number;
    liftRotY: number;
    spinProduct: boolean;
    moved: boolean;
  } | null = null;
  private exitTransition: { target: RoomId; prog: number } | null = null;

  // Opening dissolve + Wellness Lounge arched door transition
  private choreoActive = false;
  private choreoTime = 0;
  private openingEndGroup!: THREE.Group;
  private openingEndMats: THREE.MeshBasicMaterial[] = [];
  private wellnessBackdrop!: THREE.Mesh;
  private wellnessDoorGlow!: THREE.Mesh;
  private wellnessDoorLight!: THREE.Mesh;
  private wellnessDoorHalo!: THREE.Mesh;
  // Real photoreal woman: walks in from the left, sips WAKE Fit, then waits by the WAKE Korea door
  private womanGroup!: THREE.Group;
  private womanMesh!: THREE.Mesh;
  private womanShadowMat!: THREE.MeshBasicMaterial;
  private womanFrames: THREE.Texture[] = []; // 0: sip, 1: idle, 2-5: side walk cycle
  private womanBackFrames: THREE.Texture[] = []; // 0-1: rear-3/4 stride toward door
  private womanPos = new THREE.Vector3(-7.4, wellnessStoneY(-8.7), -8.7);
  private womanTarget: WomanWaypoint | null = null;
  private womanQueue: WomanWaypoint[] = [];
  private womanPause = 0;
  private womanPauseSip = false;
  private womanAutoDelay = 0;
  private womanSpeed = 1.5;
  private womanEnterOnArrive = false;
  private womanFollowCam = false;
  private womanWalkClock = 0;
  private womanFacing: 1 | -1 = 1;
  private womanVisualScaleX = 1;
  private womanRearIdle = false;
  private doorStartPos = new THREE.Vector3();
  private doorEntering = false;
  private doorEnterProg = 0;

  // Floor walk ripple
  private walkMarker!: THREE.Mesh;
  private walkMarkerLife = 0;

  // Showroom floating 3D remotion/three-screens (ZERO background box!) & levitating 3D pedestal spinners
  private screenWallGroup!: THREE.Group;
  private screenEntries: FloatingScreenEntry[] = [];
  private screenReverse = false;
  private screenProgress = 0;
  private showroomWing: ShowroomWing = 'all';
  private pedestalSpinners: PedestalSpinnerEntry[] = [];
  private liftedProductId: string | null = null;
  private liftRotX = 0;
  private liftRotY = 0;
  private pedestalPlateMats: { id: string; mat: THREE.MeshBasicMaterial }[] = [];

  // Language-reactive 3D plaques & wing banners
  private galleryPlaqueMats: { id: 'showroom' | 'academy' | 'emptying'; mat: THREE.MeshBasicMaterial }[] = [];
  private healthWingBannerMat!: THREE.MeshBasicMaterial;
  private beautyWingBannerMat!: THREE.MeshBasicMaterial;

  // 3D ambient sunlit dust motes, dry sauna steam & Business Academy live LED stage video
  private dustPoints!: THREE.Points;
  private saunaSteam!: THREE.Points;
  private academyVideo: HTMLVideoElement | null = null;
  private academyVideoTex: THREE.VideoTexture | null = null;
  private academyLedScreen: THREE.Mesh | null = null;
  private pendingAcademySeek: number | null = null;

  // Raycasting
  private targets: ClickTarget[] = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2(-99, -99);
  private hovered: ClickTarget | null = null;

  private rafId = 0;
  private clock = new THREE.Clock();
  private disposed = false;

  constructor(container: HTMLElement, cb: Wake3DCallbacks, initialLang: LangCode = 'ko') {
    this.container = container;
    this.cb = cb;
    this.lang = initialLang;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#141412');

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 140);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.domElement.style.touchAction = 'none';
    this.applyViewportSize(w, h);
    container.appendChild(this.renderer.domElement);

    // Rich architectural museum lighting for solid 3D pedestals & .glb products
    this.scene.add(new THREE.AmbientLight('#fffaf0', 1.15));
    const keyLight = new THREE.DirectionalLight('#fff2dc', 2.2);
    keyLight.position.set(5, 9, 6);
    this.scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight('#d8f5f0', 0.72);
    fillLight.position.set(-6, 5, 4);
    this.scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight('#ffe6c0', 0.65);
    rimLight.position.set(0, 6, -7);
    this.scene.add(rimLight);

    this.roomGroups = {
      wellness: new THREE.Group(),
      gallery: new THREE.Group(),
      showroom: new THREE.Group(),
      academy: new THREE.Group(),
      emptying: new THREE.Group(),
    };
    this.roomBounds = {
      wellness: [-0.9, 0.9, -0.9, 0.9],
      gallery: [-3.2, 3.2, -2.4, 2.9],
      showroom: [-5.3, 5.3, -7.6, 7.8],
      academy: [-2.8, 2.8, -2.4, 2.9],
      emptying: [-2.8, 2.8, -2.8, 2.9],
    };
    Object.values(this.roomGroups).forEach((g) => {
      g.visible = false;
      this.scene.add(g);
    });

    this.buildWellnessRoom();
    this.buildGalleryRoom();
    this.buildShowroomPalace();
    this.buildAcademyRoom();
    this.buildEmptyingRoom();
    this.buildWalkMarker();
    this.buildDust();

    this.enterRoom('wellness', true, false);
    this.bindEvents();
    this.animate();
  }

  private loadSRGB(url: string): THREE.Texture {
    const tex = this.texLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  /**
   * Builds a TRUE 360째 directional photorealistic architectural enclosure:
   * - Front wall: front hero photograph
   * - Left wall: dedicated 90째 left architectural photograph
   * - Right wall: dedicated 90째 right architectural photograph
   * - Back wall: dedicated 180째 rear entrance photograph
   * - Floor & Ceiling: real procedural architectural materials matching the room!
   */
  private addDirectionalRoom(group: THREE.Group, spec: DirectionalRoomSpec): THREE.Mesh {
    const halfW = STAGE_W / 2;
    const zCenter = STAGE_Z + ROOM_DEPTH / 2;

    const frontMat = new THREE.MeshBasicMaterial({
      map: this.loadSRGB(spec.front),
      transparent: Boolean(spec.makeFrontTransparent),
      opacity: 1,
      toneMapped: false,
    });
    const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(STAGE_W, STAGE_H), frontMat);
    frontWall.position.set(0, EYE_Y, STAGE_Z);
    group.add(frontWall);

    const leftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_DEPTH, STAGE_H),
      new THREE.MeshBasicMaterial({ map: this.loadSRGB(spec.left), toneMapped: false }),
    );
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-halfW, EYE_Y, zCenter);
    group.add(leftWall);

    const rightWall = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_DEPTH, STAGE_H),
      new THREE.MeshBasicMaterial({ map: this.loadSRGB(spec.right), toneMapped: false }),
    );
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(halfW, EYE_Y, zCenter);
    group.add(rightWall);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(STAGE_W, STAGE_H),
      new THREE.MeshBasicMaterial({ map: this.loadSRGB(spec.back), toneMapped: false }),
    );
    backWall.rotation.y = Math.PI;
    backWall.position.set(0, EYE_Y, STAGE_Z + ROOM_DEPTH);
    group.add(backWall);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(STAGE_W, ROOM_DEPTH), spec.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, EYE_Y - STAGE_H / 2, zCenter);
    group.add(floor);

    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(STAGE_W, ROOM_DEPTH), spec.ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, EYE_Y + STAGE_H / 2, zCenter);
    group.add(ceil);

    return frontWall;
  }

  // ------------------------------------------------------------------
  // PUBLIC CONTROLS
  // ------------------------------------------------------------------
  public setLanguage(lang: LangCode) {
    this.lang = lang;
    const t = UI_TEXT[lang];
    for (const pm of this.galleryPlaqueMats) {
      const cat = t.categories.find((c) => c.id === pm.id)!;
      pm.mat.map?.dispose();
      pm.mat.map = createPlaqueTex(cat.num, cat.title, cat.painting);
      pm.mat.needsUpdate = true;
    }
    if (this.healthWingBannerMat) {
      this.healthWingBannerMat.map?.dispose();
      this.healthWingBannerMat.map = createWingBannerTex(`?뙼 ${t.wingHealth}`, '#e3c58a', 'rgba(30, 20, 13, 0.92)');
      this.healthWingBannerMat.needsUpdate = true;
    }
    if (this.beautyWingBannerMat) {
      this.beautyWingBannerMat.map?.dispose();
      this.beautyWingBannerMat.map = createWingBannerTex(`??${t.wingBeauty}`, '#e3c58a', 'rgba(30, 20, 13, 0.92)');
      this.beautyWingBannerMat.needsUpdate = true;
    }
    for (const pp of this.pedestalPlateMats) {
      const p = PRODUCTS.find((x) => x.id === pp.id);
      if (p) {
        pp.mat.map?.dispose();
        pp.mat.map = createPlaqueTex('', p.name[lang], p.priceLabel, p.accentColor);
        pp.mat.needsUpdate = true;
      }
    }
    for (const tg of this.targets) {
      if (tg.kind === 'portal') {
        const cat = t.categories.find((c) => c.id === tg.id);
        if (cat) tg.label = cat.title;
      } else if (tg.kind === 'product') {
        const p = PRODUCTS.find((x) => x.id === tg.id);
        if (p) tg.label = p.name[lang];
      } else if (tg.kind === 'door') {
        tg.label = t.doorCta;
      } else if (tg.kind === 'exit') {
        tg.label = tg.id === 'wellness' ? t.exitToWellness : t.exitToGallery;
      }
    }
  }

  public putDownLiftedProduct() {
    if (this.liftedProductId !== null) {
      this.liftedProductId = null;
      this.liftRotX = 0;
      this.liftRotY = 0;
      this.cb.onLiftedProductChange(null);
    }
  }

  public inspectLiftedProductDetails() {
    if (this.liftedProductId) {
      this.cb.onSelectProduct(this.liftedProductId);
    }
  }

  public setShowroomWing(wing: ShowroomWing) {
    this.showroomWing = wing;
    this.putDownLiftedProduct();
    if (this.currentRoom === 'showroom') {
      if (wing === 'health') this.walkCameraTo(-0.4, -2.0, Math.PI / 2);
      else if (wing === 'beauty') this.walkCameraTo(0.4, -2.0, -Math.PI / 2);
      else this.walkCameraTo(0, 6.75, 0);
    }
    this.rebuildFloatingScreens();
  }

  public setScreenReverse(rev: boolean) {
    this.screenReverse = rev;
  }

  public walkToProduct(productId: string, wing: 'health' | 'beauty') {
    const slot = SHOWROOM_SLOTS.find((s) => s.productId === productId);
    if (slot) {
      this.walkCameraTo(slot.camX, slot.camZ, slot.camYaw);
    } else {
      this.walkCameraTo(wing === 'health' ? -0.4 : 0.4, -2.0, wing === 'health' ? Math.PI / 2 : -Math.PI / 2);
    }
  }

  public walkCameraTo(x: number, z: number, targetYaw?: number) {
    this.fpTarget = new THREE.Vector3(x, 0, z);
    if (targetYaw !== undefined) this.fpYaw = targetYaw;
  }

  /** In the WAKE Korea lounge: she walks in from the left and waits beside the WAKE Korea door (she already had her WAKE Fit in the first room). */
  public playLoungeIntro() {
    if (this.currentRoom !== 'wellness') return;
    this.womanGroup.visible = true;
    this.womanGroup.scale.setScalar(1);
    const mat = this.womanMesh.material as THREE.MeshBasicMaterial;
    mat.opacity = 1;
    mat.color.set('#fff0de');
    this.womanShadowMat.opacity = 0.92;
    this.womanPos.set(-7.4, wellnessStoneY(-8.7), -8.7);
    this.womanGroup.position.copy(this.womanPos);
    this.womanFacing = 1;
    this.womanVisualScaleX = 1;
    this.womanRearIdle = false;
    this.womanAutoDelay = 0.2;
    this.womanPause = 0;
    this.womanSpeed = 1.9;
    this.womanFollowCam = false;
    this.womanEnterOnArrive = false;
    this.womanTarget = { p: new THREE.Vector3(0.95, wellnessStoneY(-9.35), -9.35), faceAfter: -1 };
    this.womanQueue = [];
  }

  /** Woman walks up to the WAKE Korea door; the door opens as she reaches it. */
  public walkWomanToDoorAndEnter() {
    if (this.currentRoom !== 'wellness' || this.doorEntering) return;
    const door = new THREE.Vector3(0, wellnessStoneY(DOOR_STOP_Z), DOOR_STOP_Z);
    const dist = Math.hypot(door.x - this.womanPos.x, door.z - this.womanPos.z);
    this.womanAutoDelay = 0;
    this.womanPause = 0;
    this.womanQueue = [];
    this.womanFollowCam = false;
    if (dist < 0.5 || dist > 5.0) {
      // Already at the door (or still far off-screen): open right away
      this.womanTarget = null;
      this.startDoorOpen();
      return;
    }
    this.womanSpeed = 2.1;
    this.womanTarget = { p: door };
    this.womanEnterOnArrive = true;
  }

  private startDoorOpen() {
    this.doorEntering = true;
    this.doorEnterProg = 0;
    this.doorStartPos.copy(this.womanPos);
    this.womanEnterOnArrive = false;
  }

  /** CTA button / door tap: open the WAKE Korea door (woman walks in first). */
  public enterWellnessDoor() {
    if (this.currentRoom !== 'wellness') return;
    if (this.choreoActive) {
      this.skipChoreographyToDoorView();
    }
    this.walkWomanToDoorAndEnter();
  }

  public startOpeningWalkChoreography() {
    this.enterRoom('wellness', true, true);
  }

  public skipChoreographyToDoorView() {
    this.choreoActive = false;
    this.openingEndGroup.visible = false;
    this.wellnessDoorGlow.visible = true;
    (this.wellnessBackdrop.material as THREE.MeshBasicMaterial).opacity = 1;
    this.fpPos.set(0, 0, 0);
    this.fpYaw = 0;
    this.fpPitch = 0;
    this.smoothPos.set(0, EYE_Y, 0);
    this.smoothYaw = 0;
    this.smoothPitch = 0;
    this.playLoungeIntro();
    this.cb.onChoreographyDone();
  }

  public seekAcademyVideo(seconds: number) {
    if (!this.academyVideo) return;
    const t = Math.max(0, seconds);
    if (this.academyVideo.readyState >= 1) {
      this.pendingAcademySeek = null;
      this.academyVideo.currentTime = t;
      this.academyVideo.play().catch(() => {});
    } else {
      this.pendingAcademySeek = t;
      this.academyVideo.load();
    }
  }

  public setAcademyVideoMuted(muted: boolean) {
    if (!this.academyVideo) return;
    this.academyVideo.muted = muted;
    if (!muted && this.academyVideo.paused) {
      this.academyVideo.play().catch(() => {});
    }
  }

  public enterRoom(room: RoomId, instant = false, runOpeningChoreo = false) {
    this.currentRoom = room;
    this.doorEntering = false;
    this.doorEnterProg = 0;
    this.exitTransition = null;
    this.putDownLiftedProduct();
    this.fpTarget = null;
    this.choreoActive = false;

    (Object.keys(this.roomGroups) as RoomId[]).forEach((r) => {
      this.roomGroups[r].visible = r === room;
    });

    if (this.academyVideo) {
      if (room === 'academy') {
        if (this.academyVideo.readyState >= 1) {
          this.academyVideo.currentTime = 0;
        }
        // Try playing WITH Chairman toast audio enabled immediately; fall back to muted autoplay if browser requires gesture
        this.academyVideo.muted = false;
        this.academyVideo.play().catch(() => {
          if (!this.academyVideo) return;
          this.academyVideo.muted = true;
          this.academyVideo.play().catch(() => {});
        });
      } else {
        this.academyVideo.pause();
        this.academyVideo.muted = true;
      }
    }

    this.fpPos.set(0, 0, room === 'showroom' ? 6.75 : 0);
    this.fpYaw = 0;
    this.fpPitch = 0;
    this.resetDoorLight();

    if (room === 'wellness') {
      if (runOpeningChoreo) {
        this.choreoActive = true;
        this.choreoTime = 0;
        this.openingEndGroup.visible = true;
        this.openingEndMats.forEach((m) => (m.opacity = 1));
        this.wellnessDoorGlow.visible = false;
        // First oak-barrel room: the woman appears, drinks her WAKE Fit, then walks off to the right
        this.womanGroup.visible = true;
        this.womanGroup.scale.setScalar(OPEN_H / 2.86);
        this.womanPos.set(OPEN_START_X, OPEN_FLOOR_Y, OPEN_Z);
        this.womanGroup.position.copy(this.womanPos);
        this.womanGroup.rotation.y = 0;
        this.womanFacing = 1;
        this.womanVisualScaleX = 1;
        this.womanMesh.scale.set(1, 1, 1);
        const wm = this.womanMesh.material as THREE.MeshBasicMaterial;
        wm.map = this.womanFrames[0];
        wm.opacity = 0;
        wm.color.set('#fff6ec');
        this.womanShadowMat.opacity = 0;
        this.womanTarget = null;
        this.womanQueue = [];
        (this.wellnessBackdrop.material as THREE.MeshBasicMaterial).opacity = 0;
      } else {
        this.openingEndGroup.visible = false;
        this.wellnessDoorGlow.visible = true;
        (this.wellnessBackdrop.material as THREE.MeshBasicMaterial).opacity = 1;
        this.playLoungeIntro();
      }
    }

    if (instant) {
      this.smoothPos.set(this.fpPos.x, EYE_Y, this.fpPos.z);
      this.smoothYaw = this.fpYaw;
      this.smoothPitch = this.fpPitch;
      this.applyCamera(0);
    }
  }

  // ------------------------------------------------------------------
  // 1. SEAMLESS 360째 CURVED OAK BARREL WELLNESS LOUNGE
  //    (Continuous circular oak-barrel cylinder with zero box seams + grounded 4-direction turning woman!)
  // ------------------------------------------------------------------
  private buildWellnessRoom() {
    const g = this.roomGroups.wellness;

    // Seamless 360째 circular oak-barrel panorama mapped onto a smooth 96-segment curved cylinder!
    const panoTex = this.loadSRGB('./scenes/wellness_pano360.jpg?v=3');
    panoTex.wrapS = THREE.RepeatWrapping;
    panoTex.wrapT = THREE.ClampToEdgeWrapping;
    panoTex.repeat.set(-1, 1);
    panoTex.offset.set(1, 0);

    const barrelR = 14.0;
    const barrelH = 15.8;
    const barrelMat = new THREE.MeshBasicMaterial({
      map: panoTex,
      side: THREE.BackSide,
      transparent: true,
      opacity: 1,
      toneMapped: false,
    });
    const barrelMesh = new THREE.Mesh(new THREE.CylinderGeometry(barrelR, barrelR, barrelH, 96, 1, true), barrelMat);
    barrelMesh.position.set(0, EYE_Y, 0);
    barrelMesh.renderOrder = -10;
    barrelMat.depthWrite = false;
    g.add(barrelMesh);
    this.wellnessBackdrop = barrelMesh;

    const ceilCap = new THREE.Mesh(
      new THREE.CircleGeometry(barrelR + 0.3, 64),
      new THREE.MeshBasicMaterial({ color: '#4c3827', side: THREE.BackSide, toneMapped: false }),
    );
    ceilCap.rotation.x = -Math.PI / 2;
    ceilCap.position.set(0, EYE_Y + barrelH / 2 - 0.05, 0);
    g.add(ceilCap);

    const floorCap = new THREE.Mesh(
      new THREE.CircleGeometry(barrelR + 0.3, 64),
      new THREE.MeshBasicMaterial({ color: '#b4a896', side: THREE.FrontSide, toneMapped: false }),
    );
    floorCap.rotation.x = -Math.PI / 2;
    floorCap.position.set(0, EYE_Y - barrelH / 2 + 0.05, 0);
    g.add(floorCap);

    // Seamless 3D Opening End Box (opening_end.png) for Phase 1 choreography
    this.openingEndGroup = new THREE.Group();
    const openTex = this.loadSRGB('./scenes/opening_end.png');
    const openFrontMat = new THREE.MeshBasicMaterial({ map: openTex, transparent: true, opacity: 1, toneMapped: false });

    const openWrapTex = this.loadSRGB('./scenes/opening_end.png');
    openWrapTex.wrapS = THREE.MirroredRepeatWrapping;
    openWrapTex.wrapT = THREE.ClampToEdgeWrapping;
    const openSideMat = new THREE.MeshBasicMaterial({
      map: openWrapTex,
      color: new THREE.Color(0.86, 0.84, 0.82),
      transparent: true,
      opacity: 1,
      toneMapped: false,
    });
    const openFloorMat = new THREE.MeshBasicMaterial({ color: '#dddad4', transparent: true, opacity: 1, toneMapped: false });
    const openCeilMat = new THREE.MeshBasicMaterial({ color: '#6b553b', transparent: true, opacity: 1, toneMapped: false });
    this.openingEndMats = [openFrontMat, openSideMat, openFloorMat, openCeilMat];

    const openDepth = 14.0;
    const openZ = STAGE_Z + 0.08;
    const openFront = new THREE.Mesh(new THREE.PlaneGeometry(STAGE_W, STAGE_H), openFrontMat);
    openFront.position.set(0, EYE_Y, openZ);
    const openLeft = new THREE.Mesh(new THREE.PlaneGeometry(openDepth, STAGE_H), openSideMat);
    openLeft.rotation.y = Math.PI / 2;
    openLeft.position.set(-STAGE_W / 2, EYE_Y, openZ + openDepth / 2);
    const openRight = new THREE.Mesh(new THREE.PlaneGeometry(openDepth, STAGE_H), openSideMat);
    openRight.rotation.y = -Math.PI / 2;
    openRight.position.set(STAGE_W / 2, EYE_Y, openZ + openDepth / 2);
    const openFloor = new THREE.Mesh(new THREE.PlaneGeometry(STAGE_W, openDepth), openFloorMat);
    openFloor.rotation.x = -Math.PI / 2;
    openFloor.position.set(0, EYE_Y - STAGE_H / 2, openZ + openDepth / 2);
    const openCeil = new THREE.Mesh(new THREE.PlaneGeometry(STAGE_W, openDepth), openCeilMat);
    openCeil.rotation.x = Math.PI / 2;
    openCeil.position.set(0, EYE_Y + STAGE_H / 2, openZ + openDepth / 2);
    this.openingEndGroup.add(openFront, openLeft, openRight, openFloor, openCeil);
    this.openingEndGroup.visible = false;
    g.add(this.openingEndGroup);

    // Photoreal woman sprites v2 (shared bottom-aligned canvas)
    this.womanFrames.push(this.loadSRGB('./scenes/woman2_sip.png'));
    this.womanFrames.push(this.loadSRGB('./scenes/woman2_idle.png'));
    for (let i = 0; i < 4; i++) this.womanFrames.push(this.loadSRGB(`./scenes/woman2_walk${i}.png`));
    for (let i = 0; i < 2; i++) this.womanBackFrames.push(this.loadSRGB(`./scenes/woman2_back${i}.png`));

    this.womanGroup = new THREE.Group();
    const wHeight = 2.86;
    const wWidth = wHeight * WOMAN_ASPECT;
    const wGeo = new THREE.PlaneGeometry(wWidth, wHeight);
    wGeo.translate(0, wHeight / 2 - 0.028, 0); // canvas keeps a 6px (~1%) margin under the soles
    this.womanMesh = new THREE.Mesh(
      wGeo,
      new THREE.MeshBasicMaterial({
        map: this.womanFrames[0],
        transparent: true,
        alphaTest: 0.06,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    );
    this.womanMesh.renderOrder = 2;
    this.womanGroup.add(this.womanMesh);

    const contactTex = createContactShadowTex();
    this.womanShadowMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0.92, depthWrite: false });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.84), this.womanShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.008, 0.06);
    shadow.renderOrder = 1;
    const soleAO = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.14), this.womanShadowMat);
    soleAO.position.set(0, 0.018, -0.02);
    soleAO.renderOrder = 1;
    this.womanGroup.add(shadow, soleAO);
    this.womanGroup.position.copy(this.womanPos);
    this.womanGroup.visible = false;
    g.add(this.womanGroup);

    // Door-opening light: warm arched glow that parts from the center seam as the double door opens
    const doorW = 2.9;
    const rectH = 2.96;
    const archShape = new THREE.Shape();
    archShape.moveTo(-doorW / 2, 0);
    archShape.lineTo(-doorW / 2, rectH);
    archShape.absellipse(0, rectH, doorW / 2, 0.77, Math.PI, 0, true, 0);
    archShape.lineTo(doorW / 2, 0);
    archShape.closePath();
    const archGeo = new THREE.ShapeGeometry(archShape, 40);
    const archPos = archGeo.attributes.position;
    const archUv = new Float32Array(archPos.count * 2);
    for (let i = 0; i < archPos.count; i++) {
      archUv[i * 2] = (archPos.getX(i) + doorW / 2) / doorW;
      archUv[i * 2 + 1] = archPos.getY(i) / (rectH + 0.77);
    }
    archGeo.setAttribute('uv', new THREE.BufferAttribute(archUv, 2));
    const lightCanvas = document.createElement('canvas');
    lightCanvas.width = 256;
    lightCanvas.height = 512;
    const lctx = lightCanvas.getContext('2d')!;
    const lg = lctx.createRadialGradient(128, 300, 10, 128, 300, 330);
    lg.addColorStop(0, '#fffaf0');
    lg.addColorStop(0.35, '#ffe9bf');
    lg.addColorStop(0.75, '#f2c47e');
    lg.addColorStop(1, '#c98f45');
    lctx.fillStyle = lg;
    lctx.fillRect(0, 0, 256, 512);
    const lightTex = new THREE.CanvasTexture(lightCanvas);
    lightTex.colorSpace = THREE.SRGBColorSpace;
    this.wellnessDoorLight = new THREE.Mesh(
      archGeo,
      new THREE.MeshBasicMaterial({ map: lightTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    );
    this.wellnessDoorLight.position.set(0.03, -2.67, -13.3);
    this.wellnessDoorLight.renderOrder = 1;
    g.add(this.wellnessDoorLight);

    this.wellnessDoorHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(7.5, 7.0),
      new THREE.MeshBasicMaterial({
        map: createSoftGlowTex(),
        color: '#ffd9a0',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.wellnessDoorHalo.position.set(0.03, -0.6, -13.2);
    this.wellnessDoorHalo.renderOrder = 1;
    g.add(this.wellnessDoorHalo);
    this.resetDoorLight();

    // Interactive arched WAKE Korea oak double door hitbox & warm gold arch glow aligned on front cylinder arc!
    // depthWrite: false ensures transparent hitboxes NEVER punch black holes into the background barrel cylinder!
    const archGlow = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.48, 40, 1, 0, Math.PI),
      new THREE.MeshBasicMaterial({
        color: '#ffe39e',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    archGlow.position.set(0, 0.1, -13.45);
    this.wellnessDoorGlow = archGlow;
    g.add(archGlow);

    const doorHit = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 4.0),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    doorHit.position.set(0, -0.35, -13.35);
    g.add(doorHit);

    this.targets.push({
      mesh: doorHit,
      room: 'wellness',
      kind: 'door',
      id: 'gallery',
      label: UI_TEXT[this.lang].doorCta,
      hoverRing: archGlow,
    });
  }

  // ------------------------------------------------------------------
  // 2. PHOTOREALISTIC 360째 BRAND GALLERY (gallery.jpg + real left/right/back views!)
  // ------------------------------------------------------------------
  private buildGalleryRoom() {
    const g = this.roomGroups.gallery;
    const oakFloor = createOakTex(16, false);
    oakFloor.repeat.set(3, 3);

    this.addDirectionalRoom(g, {
      front: './scenes/gallery.jpg',
      left: './scenes/gallery_left.jpg',
      right: './scenes/gallery_right.jpg',
      back: './scenes/gallery_back.jpg',
      floorMat: new THREE.MeshBasicMaterial({ map: oakFloor, color: '#d4c3ab', toneMapped: false }),
      ceilMat: new THREE.MeshBasicMaterial({ color: '#e4ddd2', toneMapped: false }),
    });

    const t = UI_TEXT[this.lang];
    for (const cat of t.categories) {
      const cx = (cat.frame.left + cat.frame.width / 2) / 100;
      const cy = (cat.frame.top + cat.frame.height / 2) / 100;
      const pos = uvToStage(cx, cy, 0.24);
      const k = Math.abs(STAGE_Z + 0.24) / Math.abs(STAGE_Z);
      const pw = (cat.frame.width / 100) * STAGE_W * k;
      const ph = (cat.frame.height / 100) * STAGE_H * k;

      const borderGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(pw + 0.08, ph + 0.08));
      const borderLine = new THREE.LineSegments(
        borderGeo,
        new THREE.LineBasicMaterial({ color: '#f4d698', transparent: true, opacity: 0.35 }),
      );
      borderLine.position.copy(pos);
      g.add(borderLine);

      const artHit = new THREE.Mesh(
        new THREE.PlaneGeometry(pw, ph),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }),
      );
      artHit.position.set(pos.x, pos.y, pos.z + 0.04);
      g.add(artHit);

      const plaquePos = uvToStage(cat.plaqueX / 100, (cat.plaqueY + 2.2) / 100, 0.34);
      const pMat = new THREE.MeshBasicMaterial({
        map: createPlaqueTex(cat.num, cat.title, cat.painting),
        toneMapped: false,
      });
      this.galleryPlaqueMats.push({ id: cat.id, mat: pMat });
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 0.7), pMat);
      plaque.position.copy(plaquePos);
      g.add(plaque);

      this.targets.push({ mesh: artHit, room: 'gallery', kind: 'portal', id: cat.id, label: cat.title });
      this.targets.push({ mesh: plaque, room: 'gallery', kind: 'portal', id: cat.id, label: cat.title });
    }

    // Rear entrance door on gallery_back.jpg -> exit back to Wellness Lounge!
    this.addRearExitPortal(g, 'gallery', 'wellness', 0, 1.5, STAGE_Z + ROOM_DEPTH - 0.18, UI_TEXT[this.lang].exitToWellness);
  }

  /** Adds a subtle glowing rear entrance/exit portal on the back wall (180째 behind visitor) to walk back out! */
  private addRearExitPortal(
    group: THREE.Group,
    room: RoomId,
    targetRoom: RoomId,
    x: number,
    y: number,
    z: number,
    label: string,
  ) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.28, 40, 1, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color: '#ffe39e', transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
    );
    ring.rotation.y = Math.PI;
    ring.position.set(x, y + 0.5, z);
    group.add(ring);

    const hit = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 4.2),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, side: THREE.DoubleSide }),
    );
    hit.rotation.y = Math.PI;
    hit.position.set(x, y, z - 0.05);
    group.add(hit);

    this.targets.push({
      mesh: hit,
      room,
      kind: 'exit',
      id: targetRoom,
      label,
      hoverRing: ring,
    });
  }

  // ------------------------------------------------------------------
  // 3. REAL 3D LUXURY PALACE SHOWROOM (exact match to reference boutique + WAKE Korea back monitor!)
  // ------------------------------------------------------------------
  private buildShowroomPalace() {
    const g = this.roomGroups.showroom;
    const built = buildPalaceShowroom(g, this.texLoader, this.lang);
    this.pedestalSpinners = built.pedestalSpinners;
    this.pedestalPlateMats = built.pedestalPlateMats;
    this.healthWingBannerMat = built.healthWingBannerMat;
    this.beautyWingBannerMat = built.beautyWingBannerMat;
    this.screenWallGroup = built.screenWallGroup;

    for (const pt of built.productTargets) {
      this.targets.push({
        mesh: pt.mesh,
        room: 'showroom',
        kind: 'product',
        id: pt.id,
        label: pt.label,
        hoverRing: pt.hoverRing,
      });
    }
    this.targets.push({
      mesh: built.exitDoorTarget.mesh,
      room: 'showroom',
      kind: 'exit',
      id: 'gallery',
      label: UI_TEXT[this.lang].exitToGallery,
      hoverRing: built.exitDoorTarget.hoverRing,
    });
    this.rebuildFloatingScreens();
  }

  private rebuildFloatingScreens() {
    if (!this.screenWallGroup) return;
    while (this.screenWallGroup.children.length) {
      this.screenWallGroup.remove(this.screenWallGroup.children[0]);
    }
    this.targets = this.targets.filter((t) => t.kind !== 'screen');
    this.screenEntries = [];

    const items =
      this.showroomWing === 'all'
        ? THREE_SCREEN_ITEMS.slice(0, 6)
        : THREE_SCREEN_ITEMS.filter((x) => x.wing === this.showroomWing).slice(0, 6);

    const n = items.length;
    // 1.5x larger floating overhead product frames (0.82 -> 1.23)
    const pw = 1.23;
    const ph = 1.23;
    const step = SCREEN_STEP;

    items.forEach((item, i) => {
      const along = (i - (n - 1) / 2) * step;
      const fg = new THREE.Group();
      fg.position.set(along, SCREEN_OFF[i % SCREEN_OFF.length], SCREEN_DEPTH[i % SCREEN_DEPTH.length]);
      fg.rotation.y = 0.1 - along * 0.028;

      // Slim picture frame only ??ZERO background box behind floating frames!
      const frameMat = new THREE.MeshBasicMaterial({
        color: '#e3c58a',
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      });
      const frameMesh = new THREE.Mesh(new THREE.PlaneGeometry(pw + 0.09, ph + 0.09), frameMat);
      frameMesh.position.z = -0.014;
      fg.add(frameMesh);

      const imgMat = new THREE.MeshBasicMaterial({
        map: this.loadSRGB(item.image),
        color: new THREE.Color(1, 1, 1),
        toneMapped: false,
        side: THREE.DoubleSide,
      });
      const imgMesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), imgMat);
      fg.add(imgMesh);

      this.screenWallGroup.add(fg);
      this.screenEntries.push({ item, group: fg, along, frameMat, imgMat, imgMesh });
      this.targets.push({
        mesh: imgMesh,
        room: 'showroom',
        kind: 'screen',
        id: item.id,
        label: item.price ? `${item.title} 쨌 ${item.price}` : item.title,
        screenItem: item,
      });
    });
  }

  // ------------------------------------------------------------------
  // 4. PHOTOREALISTIC 360째 BUSINESS ACADEMY AUDITORIUM
  //    (academy.jpg + dedicated real left / right / rear views!)
  // ------------------------------------------------------------------
  private buildAcademyRoom() {
    const g = this.roomGroups.academy;
    const darkFloor = createOakTex(24, true);
    darkFloor.repeat.set(3, 3);
    const oakCeil = createOakTex(32, false);
    oakCeil.repeat.set(3, 3);

    this.addDirectionalRoom(g, {
      front: './scenes/academy.jpg',
      left: './scenes/academy_left.jpg',
      right: './scenes/academy_right.jpg',
      back: './scenes/academy_back.jpg',
      floorMat: new THREE.MeshBasicMaterial({ map: darkFloor, color: '#6b5346', toneMapped: false }),
      ceilMat: new THREE.MeshBasicMaterial({ map: oakCeil, color: '#a28363', toneMapped: false }),
    });

    // Live 3D Cinema LED Stage Screen locked pixel-exact inside the auditorium bezel in academy.jpg!
    // Same-origin video (no crossOrigin CORS quirk) + crisp WAYXEL poster backdrop so Frame 0 NEVER flashes black!
    const video = document.createElement('video');
    video.src = './video/academy_stage.mp4?v=wake2';
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.style.cssText = 'position:fixed;width:2px;height:2px;opacity:0.001;pointer-events:none;bottom:0;left:0;z-index:-1;';
    document.body.appendChild(video);
    video.addEventListener('loadedmetadata', () => {
      if (this.pendingAcademySeek !== null) {
        video.currentTime = this.pendingAcademySeek;
        this.pendingAcademySeek = null;
      }
      if (this.currentRoom === 'academy') {
        video.play().catch(() => {});
      }
    });
    video.addEventListener('canplay', () => {
      if (this.currentRoom === 'academy' && video.paused) {
        video.play().catch(() => {});
      }
    });
    this.academyVideo = video;

    const vTex = new THREE.VideoTexture(video);
    vTex.colorSpace = THREE.SRGBColorSpace;
    vTex.minFilter = THREE.LinearFilter;
    vTex.magFilter = THREE.LinearFilter;
    this.academyVideoTex = vTex;

    const zOff = 0.14;
    const k = Math.abs(STAGE_Z + zOff) / Math.abs(STAGE_Z);
    const ledPos = uvToStage(0.4955, 0.427, zOff);
    const ledW = 0.372 * STAGE_W * k;
    const ledH = 0.2145 * STAGE_H * k;

    // Instant crisp WAYXEL hero poster immediately behind the VideoTexture so the LED screen is brightly lit from millisecond 0!
    const posterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(ledW, ledH),
      new THREE.MeshBasicMaterial({ map: this.loadSRGB('./scenes/academy_led_poster.jpg'), toneMapped: false }),
    );
    posterMesh.position.set(ledPos.x, ledPos.y, ledPos.z - 0.006);
    g.add(posterMesh);

    const ledScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(ledW, ledH),
      new THREE.MeshBasicMaterial({ map: vTex, toneMapped: false }),
    );
    ledScreen.position.copy(ledPos);
    ledScreen.visible = false; // reveal cleanly once video has decoded frame > 0 so poster shows with zero black screen!
    this.academyLedScreen = ledScreen;
    g.add(ledScreen);

    // Subtle soft LED screen glow along the auditorium stage bezel
    const ledHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(ledW * 1.06, ledH * 1.18),
      new THREE.MeshBasicMaterial({
        map: createSoftGlowTex(),
        color: '#ffe6b8',
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ledHalo.position.set(ledPos.x, ledPos.y, ledPos.z - 0.02);
    g.add(ledHalo);

    // Rear oak double exit doors on academy_back.jpg -> return cleanly to Brand Gallery!
    this.addRearExitPortal(g, 'academy', 'gallery', 0, 1.35, STAGE_Z + ROOM_DEPTH - 0.18, UI_TEXT[this.lang].exitToGallery);
  }

  // ------------------------------------------------------------------
  // 5. SEAMLESS 360째 CURVED PANORAMA EMPTYING PROGRAM FOREST RETREAT & DRY SAUNA
  //    (Continuous 360째 curved cylinder with zero corner breaks + rising sauna steam + rear exit trail!)
  // ------------------------------------------------------------------
  private buildEmptyingRoom() {
    const g = this.roomGroups.emptying;

    // Seamless 360째 multi-band blended panorama mapped onto a smooth 96-segment curved cylinder!
    const panoTex = this.loadSRGB('./scenes/emptying_pano360.jpg');
    panoTex.wrapS = THREE.RepeatWrapping;
    panoTex.wrapT = THREE.ClampToEdgeWrapping;
    // Non-mirrored orientation from inside BackSide: u=0.5 faces straight ahead (-Z = Front emptying.jpg!)
    panoTex.repeat.set(-1, 1);
    panoTex.offset.set(1, 0);

    const panoR = 18.0;
    const panoH = 19.5;
    const cylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(panoR, panoR, panoH, 96, 1, true),
      new THREE.MeshBasicMaterial({ map: panoTex, side: THREE.BackSide, toneMapped: false }),
    );
    cylinder.position.set(0, EYE_Y, 0);
    g.add(cylinder);

    // Matching soft misty dawn sky cap & mossy boardwalk ground cap
    const skyCap = new THREE.Mesh(
      new THREE.CircleGeometry(panoR + 0.3, 64),
      new THREE.MeshBasicMaterial({ color: '#dce4e2', side: THREE.BackSide, toneMapped: false }),
    );
    skyCap.rotation.x = -Math.PI / 2;
    skyCap.position.set(0, EYE_Y + panoH / 2 - 0.05, 0);
    g.add(skyCap);

    const groundCap = new THREE.Mesh(
      new THREE.CircleGeometry(panoR + 0.3, 64),
      new THREE.MeshBasicMaterial({ color: '#6b6553', side: THREE.FrontSide, toneMapped: false }),
    );
    groundCap.rotation.x = -Math.PI / 2;
    groundCap.position.set(0, EYE_Y - panoH / 2 + 0.05, 0);
    g.add(groundCap);

    // Subtle rising 3D warm dry-sauna steam aligned over the cedar sauna chimney at 0째 front
    const sPos = new Float32Array(55 * 3);
    for (let i = 0; i < 55; i++) {
      sPos[i * 3] = 1.65 + (Math.random() - 0.5) * 1.8;
      sPos[i * 3 + 1] = 1.2 + Math.random() * 2.8;
      sPos[i * 3 + 2] = -14.2 + (Math.random() - 0.5) * 1.0;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    this.saunaSteam = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({
        map: createSoftGlowTex(),
        color: '#fff6e6',
        size: 0.45,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    );
    g.add(this.saunaSteam);

    // Rear curving boardwalk trail at 180째 (+Z) -> click or walk back out to return to Brand Gallery!
    this.addRearExitPortal(g, 'emptying', 'gallery', 0, 1.0, 15.6, UI_TEXT[this.lang].exitToGallery);
  }

  private buildWalkMarker() {
    this.walkMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.26, 32),
      new THREE.MeshBasicMaterial({ color: '#f4d698', transparent: true, opacity: 0, side: THREE.DoubleSide }),
    );
    this.walkMarker.rotation.x = -Math.PI / 2;
    this.walkMarker.position.y = 0.02;
    this.scene.add(this.walkMarker);
  }

  private buildDust() {
    const pos = new Float32Array(85 * 3);
    for (let i = 0; i < 85; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 1] = 0.2 + Math.random() * 5.2;
      pos[i * 3 + 2] = -9.2 + Math.random() * 9.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dustPoints = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: createSoftGlowTex(),
        color: '#fff4d6',
        size: 0.12,
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.scene.add(this.dustPoints);
  }

  private applyViewportSize(w: number, h: number) {
    const safeW = Math.max(1, w);
    const safeH = Math.max(1, h);
    const aspect = safeW / safeH;
    // Keep exact 46째 FOV on PC landscape; widen gracefully up to 58째 on mobile portrait (stays 100% full-bleed inside 360째 cylinders!)
    this.camera.fov = aspect >= 1.25 ? 46 : THREE.MathUtils.clamp(46 + (1.25 - aspect) * 16, 46, 58);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, safeW < 768 ? 1.5 : 2));
    this.renderer.setSize(safeW, safeH);
  }

  // ------------------------------------------------------------------
  // EVENTS: DRAG 360째 LOOK 쨌 TAP/CLICK INTERACT 쨌 PINCH-WALK (MOBILE) 쨌 SCROLL / WASD (PC)
  // ------------------------------------------------------------------
  private bindEvents() {
    const dom = this.renderer.domElement;
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist: number | null = null;
    let pinchedThisGesture = false;

    const updatePointerCoords = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.applyViewportSize(w, h);
    };

    const onOrientationChange = () => {
      window.setTimeout(onResize, 120);
    };

    const onDown = (e: PointerEvent) => {
      if (this.choreoActive) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // 2-finger pinch gesture on touch devices -> smooth forward/backward walking
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pinchedThisGesture = true;
        this.dragState = null;
        return;
      }

      pinchedThisGesture = false;
      updatePointerCoords(e);
      this.updateHover();

      const spinProduct = this.currentRoom === 'showroom' && this.liftedProductId !== null;
      this.dragState = {
        x: e.clientX,
        y: e.clientY,
        yaw: this.fpYaw,
        pitch: this.fpPitch,
        liftRotX: this.liftRotX,
        liftRotY: this.liftRotY,
        spinProduct,
        moved: false,
      };
    };

    const onMove = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (activePointers.size === 2 && lastPinchDist !== null) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const delta = dist - lastPinchDist;
        lastPinchDist = dist;
        const dir = new THREE.Vector3(-Math.sin(this.fpYaw), 0, -Math.cos(this.fpYaw));
        this.fpTarget = null;
        this.fpPos.addScaledVector(dir, delta * 0.016);
        this.clampPos();
        return;
      }

      updatePointerCoords(e);

      if (this.dragState) {
        const dx = e.clientX - this.dragState.x;
        const dy = e.clientY - this.dragState.y;
        const tapTol = e.pointerType === 'touch' ? 12 : 5;
        if (Math.hypot(dx, dy) > tapTol) this.dragState.moved = true;
        if (this.dragState.spinProduct) {
          // Rotate levitated 3D product freely 360째 in ALL directions (top, bottom, left, right, sides!)
          const k = e.pointerType === 'touch' ? 0.016 : 0.0115;
          this.liftRotY = this.dragState.liftRotY + dx * k;
          this.liftRotX = this.dragState.liftRotX + dy * k;
        } else {
          const k = e.pointerType === 'touch' ? 0.0058 : 0.0036;
          this.fpYaw = this.dragState.yaw + dx * k;
          const minPitch = this.currentRoom === 'showroom' ? -0.34 : -0.12;
          const maxPitch = this.currentRoom === 'showroom' ? 0.45 : 0.36;
          this.fpPitch = THREE.MathUtils.clamp(this.dragState.pitch + dy * k, minPitch, maxPitch);
        }
      }
      if (e.pointerType !== 'touch') {
        this.updateHover();
      }
    };

    const onCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = null;
      if (activePointers.size === 0) {
        this.dragState = null;
        pinchedThisGesture = false;
      }
    };

    const onUp = (e: PointerEvent) => {
      if (this.doorEntering) {
        activePointers.delete(e.pointerId);
        this.dragState = null;
        return;
      }
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = null;
      if (pinchedThisGesture) {
        if (activePointers.size === 0) pinchedThisGesture = false;
        this.dragState = null;
        return;
      }

      const wasClick = this.dragState && !this.dragState.moved;
      this.dragState = null;
      if (!wasClick || this.choreoActive) return;

      // Refresh raycast right at tap release so touch taps ALWAYS hit 3D objects reliably!
      updatePointerCoords(e);
      this.updateHover();

      if (this.hovered) {
        if (this.hovered.kind === 'door') {
          this.enterWellnessDoor();
        } else if (this.hovered.kind === 'exit') {
          // Smooth walk-out back through the entrance door -> return straight to Gallery (or Wellness)!
          this.exitTransition = { target: this.hovered.id as RoomId, prog: 0 };
        } else if (this.hovered.kind === 'portal') {
          this.cb.onSelectRoom(this.hovered.id as RoomId);
        } else if (this.hovered.kind === 'product') {
          // Two-stage table product interaction:
          // 1st click/tap: levitate product upward above its wine-red table so user can spin top/bottom/sides 360째!
          // 2nd click/tap on the lifted product: open full description & purchase sheet!
          if (this.liftedProductId === this.hovered.id) {
            this.cb.onSelectProduct(this.hovered.id);
          } else {
            this.liftedProductId = this.hovered.id;
            this.liftRotX = 0;
            this.liftRotY = 0;
            const slot = SHOWROOM_SLOTS.find((s) => s.productId === this.hovered!.id);
            if (slot) this.walkCameraTo(slot.camX, slot.camZ, slot.camYaw);
            this.cb.onLiftedProductChange(this.hovered.id);
          }
        } else if (this.hovered.kind === 'screen' && this.hovered.screenItem) {
          // Clicking an overhead air image glides camera smoothly to that product's display table!
          this.putDownLiftedProduct();
          this.walkToProduct(this.hovered.screenItem.linkedProductId, this.hovered.screenItem.wing);
          this.cb.onSelectScreenItem(this.hovered.screenItem);
        }
        if (e.pointerType === 'touch') {
          this.hovered = null;
          this.cb.onHoverLabel(null);
        }
        return;
      }

      // Clicking empty space while a product is lifted gently sets it back down onto its table!
      if (this.currentRoom === 'showroom' && this.liftedProductId) {
        this.putDownLiftedProduct();
        return;
      }

      // Wellness Lounge: tap anywhere other than the door -> the woman walks there and the view follows her around the lounge
      if (this.currentRoom === 'wellness') {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const wHit = new THREE.Vector3();
        const stonePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -wellnessStoneY(-9.0));
        let wx: number;
        let wz: number;
        if (this.raycaster.ray.intersectPlane(stonePlane, wHit)) {
          wx = wHit.x;
          wz = wHit.z;
        } else {
          // Tapped the walls/ceiling: walk toward that side of the lounge
          const dir = this.raycaster.ray.direction;
          wx = dir.x * 9;
          wz = -8.6;
        }
        wx = THREE.MathUtils.clamp(wx, -4.2, 1.9);
        wz = THREE.MathUtils.clamp(wz, -10.0, -8.4);
        if (Math.abs(wx) < 0.9 && wz < -9.8) {
          this.walkWomanToDoorAndEnter();
          return;
        }
        const wy = wellnessStoneY(wz);
        this.womanAutoDelay = 0;
        this.womanPause = 0;
        this.womanQueue = [];
        this.womanSpeed = 1.55;
        this.womanFollowCam = true;
        this.womanEnterOnArrive = false;
        this.womanTarget = { p: new THREE.Vector3(wx, wy, wz) };
        this.walkMarker.position.set(wx, wy + 0.02, wz);
        this.walkMarkerLife = 1.0;
        return;
      }

      // Click/tap anywhere on the floor plane (y = 0.0m) -> Walk your 3D viewpoint smoothly toward that spot!
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hit = new THREE.Vector3();
      const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      if (this.raycaster.ray.intersectPlane(floorPlane, hit) && hit.distanceTo(this.smoothPos) < 24) {
        if (this.currentRoom === 'showroom') {
          const b = this.roomBounds.showroom;
          const tx = THREE.MathUtils.clamp(hit.x, b[0], b[1]);
          const tz = THREE.MathUtils.clamp(hit.z, b[2], b[3]);
          this.fpTarget = new THREE.Vector3(tx, 0, tz);
          this.walkMarker.position.set(tx, 0.02, tz);
          this.walkMarkerLife = 1.0;
        } else {
          const b = this.roomBounds[this.currentRoom];
          const tx = THREE.MathUtils.clamp(hit.x * 0.65, b[0], b[1]);
          const tz = THREE.MathUtils.clamp(hit.z + 3.2, b[2], b[3]);
          this.fpTarget = new THREE.Vector3(tx, 0, tz);
          this.walkMarker.position.set(hit.x, 0.02, hit.z);
          this.walkMarkerLife = 1.0;
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (this.choreoActive) return;
      e.preventDefault();
      const dir = new THREE.Vector3(-Math.sin(this.fpYaw), 0, -Math.cos(this.fpYaw));
      this.fpTarget = null;
      this.fpPos.addScaledVector(dir, -e.deltaY * 0.0028);
      this.clampPos();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.key === 'Escape' && this.liftedProductId) {
        this.putDownLiftedProduct();
        return;
      }
      this.keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());

    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrientationChange);
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    (this as unknown as { _cleanup: () => void })._cleanup = () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }

  private clampPos() {
    const b = this.roomBounds[this.currentRoom];
    this.fpPos.x = THREE.MathUtils.clamp(this.fpPos.x, b[0], b[1]);
    this.fpPos.z = THREE.MathUtils.clamp(this.fpPos.z, b[2], b[3]);
  }

  private updateHover() {
    const active = this.targets.filter((t) => t.room === this.currentRoom);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(active.map((t) => t.mesh), false);
    if (hits.length > 0) {
      const found = active.find((t) => t.mesh === hits[0].object) || null;
      if (found !== this.hovered) {
        this.hovered = found;
        this.renderer.domElement.style.cursor = found ? 'pointer' : 'grab';
        this.cb.onHoverLabel(found ? found.label : null);
      }
    } else if (this.hovered) {
      this.hovered = null;
      this.renderer.domElement.style.cursor = 'grab';
      this.cb.onHoverLabel(null);
    }
  }

  private resetDoorLight() {
    if (!this.wellnessDoorLight) return;
    this.wellnessDoorLight.scale.x = 0.002;
    (this.wellnessDoorLight.material as THREE.MeshBasicMaterial).opacity = 0;
    (this.wellnessDoorHalo.material as THREE.MeshBasicMaterial).opacity = 0;
  }

  /** Photoreal woman: walk / sip / idle with soles locked to the stone terrace; view follows her on tap-walks. */
  private updateWoman(dt: number, t: number) {
    if (!this.womanGroup.visible) return;
    const wMat = this.womanMesh.material as THREE.MeshBasicMaterial;
    let strideScaleY = 1.0;
    const idleFrame = () => (this.womanRearIdle ? this.womanBackFrames[0] : this.womanFrames[1]);

    if (this.womanAutoDelay > 0) {
      this.womanAutoDelay = Math.max(0, this.womanAutoDelay - dt);
      wMat.map = this.womanFrames[1];
    } else if (this.womanPause > 0) {
      this.womanPause = Math.max(0, this.womanPause - dt);
      wMat.map = this.womanPauseSip ? this.womanFrames[0] : idleFrame();
      if (this.womanPauseSip) strideScaleY = 1.0 + Math.sin(t * 2.4) * 0.006;
      if (this.womanPause === 0 && this.womanQueue.length > 0) this.womanTarget = this.womanQueue.shift()!;
    } else if (this.womanTarget) {
      const tp = this.womanTarget.p;
      const dx = tp.x - this.womanPos.x;
      const dz = tp.z - this.womanPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.06) {
        const wp = this.womanTarget;
        this.womanPos.set(tp.x, wellnessStoneY(tp.z), tp.z);
        this.womanTarget = null;
        if (wp.faceAfter) {
          this.womanFacing = wp.faceAfter;
          this.womanRearIdle = false;
        }
        if (this.womanEnterOnArrive) {
          this.startDoorOpen();
          return;
        }
        if (wp.pauseAfter && wp.pauseAfter > 0) {
          this.womanPause = wp.pauseAfter;
          this.womanPauseSip = Boolean(wp.sip);
          this.womanRearIdle = false;
          wMat.map = this.womanPauseSip ? this.womanFrames[0] : idleFrame();
        } else if (this.womanQueue.length > 0) {
          this.womanTarget = this.womanQueue.shift()!;
        } else {
          wMat.map = idleFrame();
          this.womanFollowCam = false;
        }
      } else {
        const step = Math.min(dist, dt * this.womanSpeed);
        this.womanPos.x += (dx / dist) * step;
        this.womanPos.z += (dz / dist) * step;
        this.womanPos.y = wellnessStoneY(this.womanPos.z);
        this.womanWalkClock += dt;
        const walkingAway = dz < -0.18 && Math.abs(dz) > Math.abs(dx) * 0.42;
        if (walkingAway) {
          wMat.map = this.womanBackFrames[Math.floor(this.womanWalkClock * 4.4) % 2];
          this.womanFacing = dx < -0.12 ? -1 : 1;
          this.womanRearIdle = true;
        } else {
          const cycle = [2, 3, 4, 5];
          wMat.map = this.womanFrames[cycle[Math.floor(this.womanWalkClock * 5.4) % cycle.length]];
          if (Math.abs(dx) > 0.06) this.womanFacing = dx >= 0 ? 1 : -1;
          this.womanRearIdle = false;
        }
        strideScaleY = 1.0 + Math.abs(Math.sin(this.womanWalkClock * 8.0)) * 0.016;

        // "Look around": the view pans gently with her while she walks to a tapped spot
        if (this.womanFollowCam && !this.dragState) {
          const bearing = Math.atan2(-this.womanPos.x, -this.womanPos.z) * 0.8;
          let d = bearing - this.fpYaw;
          d = ((((d + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
          this.fpYaw += d * Math.min(1, dt * 1.8);
          this.fpPitch += (0 - this.fpPitch) * Math.min(1, dt * 1.8);
        }
      }
    } else {
      wMat.map = idleFrame();
      strideScaleY = 1.0 + Math.sin(t * 2.0) * 0.004;
    }

    this.womanGroup.position.copy(this.womanPos);
    this.womanVisualScaleX += (this.womanFacing - this.womanVisualScaleX) * Math.min(1, dt * 11);
    const sx = Math.abs(this.womanVisualScaleX) < 0.08 ? (this.womanFacing >= 0 ? 0.08 : -0.08) : this.womanVisualScaleX;
    this.womanMesh.scale.set(sx, strideScaleY, 1);
    this.womanGroup.rotation.y = Math.atan2(this.smoothPos.x - this.womanPos.x, this.smoothPos.z - this.womanPos.z);
  }

  private applyCamera(bob: number) {
    this.camera.position.set(this.smoothPos.x, this.smoothPos.y + bob, this.smoothPos.z);
    const look = new THREE.Vector3(
      -Math.sin(this.smoothYaw) * Math.cos(this.smoothPitch),
      Math.sin(this.smoothPitch),
      -Math.cos(this.smoothYaw) * Math.cos(this.smoothPitch),
    );
    this.camera.lookAt(this.camera.position.clone().add(look));
  }

  private animate = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    // 1. First oak-barrel room: woman appears -> sips WAKE Fit -> walks right -> dissolve into the WAKE Korea lounge
    if (this.choreoActive && this.currentRoom === 'wellness') {
      this.choreoTime += dt;
      const ct = this.choreoTime;
      const wellMat = this.wellnessBackdrop.material as THREE.MeshBasicMaterial;
      const wMat = this.womanMesh.material as THREE.MeshBasicMaterial;
      const smooth = (x: number) => x * x * (3 - 2 * x);
      let strideY = 1;

      if (ct < CH_SIP_END) {
        wMat.map = this.womanFrames[0];
        wMat.opacity = smooth(Math.min(1, ct / CH_FADE_IN));
        strideY = 1 + Math.sin(ct * 2.4) * 0.005;
        this.womanPos.x = OPEN_START_X;
      } else if (ct < CH_IDLE_END) {
        wMat.map = this.womanFrames[1];
        wMat.opacity = 1;
      } else {
        const u = Math.min(1, (ct - CH_IDLE_END) / (CH_WALK_END - CH_IDLE_END));
        this.womanPos.x = THREE.MathUtils.lerp(OPEN_START_X, OPEN_END_X, u);
        this.womanWalkClock += dt;
        wMat.map = this.womanFrames[2 + (Math.floor(this.womanWalkClock * 5.4) % 4)];
        strideY = 1 + Math.abs(Math.sin(this.womanWalkClock * 8.0)) * 0.012;
      }
      this.womanGroup.position.set(this.womanPos.x, OPEN_FLOOR_Y, OPEN_Z);
      this.womanMesh.scale.set(1, strideY, 1);
      this.womanGroup.rotation.y = 0;

      // Cross-dissolve into the WAKE Korea lounge while she walks out to the right
      const f = smooth(THREE.MathUtils.clamp((ct - CH_DISSOLVE_START) / (CH_WALK_END - CH_DISSOLVE_START), 0, 1));
      this.openingEndMats.forEach((m) => (m.opacity = 1 - f));
      wellMat.opacity = f;
      if (f > 0) wMat.opacity = 1 - f;
      this.womanShadowMat.opacity = 0.75 * wMat.opacity;
      this.fpYaw = 0;
      this.fpPos.set(0, 0, 0);
      if (ct >= CH_WALK_END) {
        this.skipChoreographyToDoorView();
      }
    } else if (this.currentRoom === 'wellness' && !this.doorEntering) {
      this.updateWoman(dt, t);
    }

    // 3. First-Person 3D Movement (WASD / Arrows / Click-Floor Walk)
    if (!this.choreoActive && !this.doorEntering) {
      let f = 0;
      let s = 0;
      if (this.keys.has('w') || this.keys.has('arrowup')) f += 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) f -= 1;
      if (this.keys.has('a')) s -= 1;
      if (this.keys.has('d')) s += 1;
      if (this.keys.has('arrowleft')) this.fpYaw += dt * 1.3;
      if (this.keys.has('arrowright')) this.fpYaw -= dt * 1.3;

      if (f || s) {
        const dir = new THREE.Vector3(-Math.sin(this.fpYaw), 0, -Math.cos(this.fpYaw));
        const side = new THREE.Vector3(-dir.z, 0, dir.x);
        this.fpTarget = null;
        this.fpPos.addScaledVector(dir, f * dt * 2.8).addScaledVector(side, s * dt * 2.2);
        this.clampPos();
        // Walking back out through the rear entrance doorway naturally returns to the Gallery (or Wellness)!
        if (!this.exitTransition && this.currentRoom !== 'wellness') {
          const exitZ = this.currentRoom === 'showroom' ? 7.55 : 2.65;
          if (this.fpPos.z >= exitZ && Math.abs(this.fpPos.x) < 2.2) {
            this.exitTransition = {
              target: this.currentRoom === 'gallery' ? 'wellness' : 'gallery',
              prog: 0,
            };
          }
        }
      } else if (this.fpTarget) {
        const delta = this.fpTarget.clone().sub(this.fpPos);
        delta.y = 0;
        const dist = delta.length();
        if (dist < 0.06) this.fpTarget = null;
        else this.fpPos.addScaledVector(delta.normalize(), Math.min(dist, dt * 3.2));
        this.clampPos();
      }
    }

    // 4a. Smooth exit back through rear entrance door -> Gallery (or Wellness)!
    if (this.exitTransition) {
      this.exitTransition.prog = Math.min(1, this.exitTransition.prog + dt * 2.8);
      const targetZ = this.currentRoom === 'showroom' ? 8.3 : 4.2;
      this.fpPos.x = THREE.MathUtils.lerp(this.fpPos.x, 0, dt * 6);
      this.fpPos.z = THREE.MathUtils.lerp(this.fpPos.z, targetZ, dt * 4.5);
      if (this.exitTransition.prog >= 1) {
        const dest = this.exitTransition.target;
        this.exitTransition = null;
        this.cb.onSelectRoom(dest);
      }
    }

    // 4b. WAKE Korea door opens (warm light parts from the seam), the woman walks into the light, camera follows -> Brand Gallery
    if (this.doorEntering && this.currentRoom === 'wellness') {
      this.doorEnterProg = Math.min(1, this.doorEnterProg + dt * 0.62);
      const p = this.doorEnterProg;
      const ease = (x: number) => x * x * (3 - 2 * x);
      const open = ease(THREE.MathUtils.clamp(p / 0.5, 0, 1));
      this.wellnessDoorLight.scale.x = Math.max(0.002, open);
      (this.wellnessDoorLight.material as THREE.MeshBasicMaterial).opacity = Math.min(1, open * 1.4);
      (this.wellnessDoorHalo.material as THREE.MeshBasicMaterial).opacity = open * 0.85;
      this.wellnessDoorHalo.scale.setScalar(0.6 + open * 0.6);

      // Woman steps through the doorway and dissolves into the light
      const walkK = ease(THREE.MathUtils.clamp((p - 0.18) / 0.6, 0, 1));
      const wz = THREE.MathUtils.lerp(this.doorStartPos.z, -10.8, walkK);
      this.womanPos.set(THREE.MathUtils.lerp(this.doorStartPos.x, 0, walkK), wellnessStoneY(wz), wz);
      this.womanGroup.position.copy(this.womanPos);
      const wMat = this.womanMesh.material as THREE.MeshBasicMaterial;
      if (walkK > 0 && walkK < 1) {
        this.womanWalkClock += dt;
        wMat.map = this.womanBackFrames[Math.floor(this.womanWalkClock * 4.4) % 2];
      }
      const fade = 1 - THREE.MathUtils.clamp((p - 0.42) / 0.36, 0, 1);
      wMat.opacity = fade;
      this.womanShadowMat.opacity = 0.92 * fade;
      this.womanMesh.scale.set(this.womanVisualScaleX, 1, 1);
      this.womanGroup.rotation.y = Math.atan2(this.smoothPos.x - this.womanPos.x, this.smoothPos.z - this.womanPos.z);

      this.fpYaw = THREE.MathUtils.lerp(this.fpYaw, 0, dt * 3);
      this.fpPitch = THREE.MathUtils.lerp(this.fpPitch, 0, dt * 3);
      if (p > 0.45) {
        this.fpPos.x = THREE.MathUtils.lerp(this.fpPos.x, 0, dt * 3);
        this.fpPos.z = THREE.MathUtils.lerp(this.fpPos.z, -4.2, dt * 2.2);
      }
      if (p >= 1) {
        this.doorEntering = false;
        this.cb.onSelectRoom('gallery');
      }
    }

    // Smooth camera damping
    const kp = 1 - Math.exp(-8 * dt);
    this.smoothPos.lerp(new THREE.Vector3(this.fpPos.x, EYE_Y, this.fpPos.z), kp);
    this.smoothYaw += (this.fpYaw - this.smoothYaw) * kp;
    this.smoothPitch += (this.fpPitch - this.smoothPitch) * kp;
    const isMoving = Boolean(this.fpTarget) || this.keys.size > 0;
    const bob = isMoving ? Math.sin(t * 9.5) * 0.018 : Math.sin(t * 1.3) * 0.004;
    this.applyCamera(bob);

    // 5. Showroom table products (seated OR levitated for 360째 top/bottom/side inspection!) + 0.5x slower 1.5x larger floating air frames!
    if (this.currentRoom === 'showroom') {
      const kLift = 1 - Math.exp(-9 * dt);
      for (const sp of this.pedestalSpinners) {
        const isLifted = this.liftedProductId === sp.id;
        const targetY = isLifted ? sp.baseY + 0.56 + Math.sin(t * 2.4) * 0.028 : sp.baseY;
        const targetSc = isLifted ? 1.36 : 1.0;
        sp.spinner.position.y += (targetY - sp.spinner.position.y) * kLift;
        const curSc = sp.pivot.scale.x + (targetSc - sp.pivot.scale.x) * kLift;
        sp.pivot.scale.setScalar(curSc);

        if (isLifted) {
          // User-controlled full 360째 X & Y rotation (inspect top, bottom, left, right, all sides!)
          sp.pivot.rotation.y += (this.liftRotY - sp.pivot.rotation.y) * kLift;
          sp.pivot.rotation.x += (this.liftRotX - sp.pivot.rotation.x) * kLift;
          (sp.glowRing.material as THREE.MeshBasicMaterial).opacity = 0.95;
        } else {
          // Gently resting & rotating upright on mahogany tabletop
          sp.pivot.rotation.y = t * 0.52;
          sp.pivot.rotation.x += (0 - sp.pivot.rotation.x) * kLift;
          (sp.glowRing.material as THREE.MeshBasicMaterial).opacity = 0.56;
        }
      }

      const hoveringScreen = this.hovered?.kind === 'screen';
      if (!hoveringScreen && this.screenEntries.length > 0) {
        // Exact half speed (0.04 vs previous 0.08)!
        this.screenProgress += dt * 0.04 * (this.screenReverse ? -1 : 1);
      }
      const n = Math.max(1, this.screenEntries.length);
      const step = SCREEN_STEP;
      const span = ((n - 1) * step) / 2;
      const p = 0.5 - 0.5 * Math.cos(this.screenProgress * Math.PI * 2);
      const travel = (-span * 0.8 + span * 1.6 * p) * (this.screenReverse ? -1 : 1);
      this.screenWallGroup.position.x = -travel;

      const accent = new THREE.Color('#e3c58a');
      const cream = new THREE.Color('#EBE2D2');
      for (const en of this.screenEntries) {
        const near = 1 - Math.min(1, Math.abs(en.along - travel) / (step * 1.55));
        const isHov = this.hovered?.mesh === en.imgMesh;
        const shadeK = isHov ? 1.0 : 0.62 + 0.38 * near;
        en.imgMat.color.setRGB(shadeK, shadeK, shadeK);
        en.frameMat.color.copy(near > 0.6 || isHov ? accent : cream);
        en.frameMat.opacity = isHov ? 1.0 : near > 0.6 ? 0.94 : 0.38;
        const targetSc = isHov ? 1.09 : 1.0;
        en.group.scale.lerp(new THREE.Vector3(targetSc, targetSc, 1), 0.16);
      }
    }

    // Floor walk marker ripple
    if (this.walkMarkerLife > 0) {
      this.walkMarkerLife = Math.max(0, this.walkMarkerLife - dt * 1.3);
      const m = this.walkMarker.material as THREE.MeshBasicMaterial;
      m.opacity = this.walkMarkerLife * 0.85;
      this.walkMarker.scale.setScalar(1 + (1 - this.walkMarkerLife) * 0.55);
    }

    // Keep Academy live LED VideoTexture refreshed & visible only once a real decoded video frame is ready!
    if (this.currentRoom === 'academy' && this.academyVideo) {
      if (this.academyVideo.readyState >= 2 && this.academyVideo.videoWidth > 0) {
        if (this.academyVideo.paused) {
          this.academyVideo.play().catch(() => {});
        }
        if (this.academyLedScreen && this.academyVideo.currentTime > 0.05) {
          this.academyLedScreen.visible = true;
        }
        if (this.academyVideoTex) this.academyVideoTex.needsUpdate = true;
      }
    }

    // Keep Wellness Lounge arch ring subtle on hover only so the real oak door LED arch stays crisp
    if (this.currentRoom === 'wellness' && this.wellnessDoorGlow) {
      const m = this.wellnessDoorGlow.material as THREE.MeshBasicMaterial;
      m.opacity = this.hovered?.kind === 'door' ? 0.45 : 0;
    }

    // Gentle sunlit dust motes & dry sauna steam
    this.dustPoints.rotation.y = t * 0.012;
    if (this.currentRoom === 'emptying' && this.saunaSteam) {
      const a = this.saunaSteam.geometry.attributes.position.array as Float32Array;
      for (let i = 1; i < a.length; i += 3) {
        a[i] += dt * 0.28;
        if (a[i] > 4.0) a[i] = 1.2;
      }
      this.saunaSteam.geometry.attributes.position.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    const clean = (this as unknown as { _cleanup?: () => void })._cleanup;
    clean?.();
    if (this.academyVideo) {
      this.academyVideo.pause();
      this.academyVideo.removeAttribute('src');
      this.academyVideo.load();
      this.academyVideo.remove();
      this.academyVideo = null;
    }
    this.academyVideoTex?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
