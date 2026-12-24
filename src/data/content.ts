import officialRaw from './official_products.json';

export type LangCode = 'ko' | 'en' | 'ja' | 'zh-TW';
export type RoomId = 'wellness' | 'gallery' | 'showroom' | 'academy' | 'emptying';
export type ShowroomWing = 'all' | 'health' | 'beauty';

export interface ProductItem {
  id: string;
  wing: 'health' | 'beauty';
  images: string[]; // 1 image or 2 alternating images
  glbUrl: string;
  purchaseUrl: string;
  priceLabel: string;
  accentColor: string;
  pedestalX?: number; // % in palace showroom.jpg (for 5 main pedestal items)
  pedestalY?: number;
  displayWidthPx?: number;
  isPedestalFeatured?: boolean;
  name: Record<LangCode, string>;
  subtitle: Record<LangCode, string>;
  description: Record<LangCode, string>;
  fairyNote: Record<LangCode, string>;
}

export interface OfficialScreenItem {
  id: string;
  wing: 'health' | 'beauty';
  title: string;
  price: string;
  image: string;
  purchaseUrl: string;
  linkedProductId: string; // matches a ProductItem.id (either one of 5 pedestals or official item)
}

interface RawOfficial {
  id: string;
  partCode: string;
  wing: 'health' | 'beauty';
  source: string;
  title: string;
  price: string;
  image: string;
  purchaseUrl: string;
}

export const LANGUAGES: { code: LangCode; label: string; short: string; flag: string; bcp47: string; whisper: string }[] = [
  { code: 'ko', label: '한국어', short: 'KR', flag: '🇰🇷', bcp47: 'ko-KR', whisper: 'korean' },
  { code: 'en', label: 'English', short: 'EN', flag: '🇺🇸', bcp47: 'en-US', whisper: 'english' },
  { code: 'ja', label: '日本語', short: 'JP', flag: '🇯🇵', bcp47: 'ja-JP', whisper: 'japanese' },
  { code: 'zh-TW', label: '中文(台灣)', short: 'TW', flag: '🇹🇼', bcp47: 'zh-TW', whisper: 'chinese' },
];

export const OFFICIAL_SHOP_URL = 'https://www.wakekor.co.kr/kr/shopping/shopping.php';
export const OFFICIAL_SITE_URL = 'https://www.wakekor.co.kr/kr/';

// 5 Flagship Pedestal Products separated cleanly into:
// - LEFT WING (건강식품관): pedestals at x = 15.5%, 27.0%, 38.5%, y = 66.5%
// - RIGHT WING (뷰티관):    pedestals at x = 61.5%, 74.0%, y = 66.5%
export const PEDESTAL_PRODUCTS: ProductItem[] = [
  {
    id: 'blackzyme',
    wing: 'health',
    images: ['./products/blackzyme.png'],
    glbUrl: './models/blackzyme.glb',
    purchaseUrl: 'https://www.wakekor.co.kr/kr/shopping/shopping.php?smode=category_detail&id=A00023&part_code=4',
    priceLabel: '₩264,000 (2 SET)',
    accentColor: '#2dd4bf',
    pedestalX: 14.3,
    pedestalY: 68.8,
    displayWidthPx: 142,
    isPedestalFeatured: true,
    name: {
      ko: '블랙자임+',
      en: 'BlackZyme+',
      ja: 'ブラックザイム+',
      'zh-TW': '黑酵素 BlackZyme+',
    },
    subtitle: {
      ko: '건강식품관 · 비건 복합 발효 효소',
      en: 'HEALTH WING · Vegan Fermented Enzyme',
      ja: '健康食品館 · ヴィーガン発酵酵素',
      'zh-TW': '健康食品館 · 純素發酵酵素',
    },
    description: {
      ko: '비건 인증 식물성 복합 발효 효소. 엄선된 흑곡과 식물 유래 복합 효소를 담아 소화를 편안하게 돕고 매일의 활력과 대사 리듬을 깨워줍니다.',
      en: 'Vegan-certified botanical fermented enzyme blend crafted with dark grains to ease digestion and awaken daily metabolic vitality.',
      ja: 'ヴィーガン認証の植物性複合発酵酵素。毎日の消化と代謝リズムを心地よくサポートします。',
      'zh-TW': '純素認證植物複合發酵酵素，溫和幫助消化並喚醒每日代謝活力。',
    },
    fairyNote: {
      ko: '비건 인증 식물성 복합 발효 효소 블랙자임 플러스입니다. 엄선된 식물 유래 효소로 편안한 소화와 매일의 활력을 돕습니다.',
      en: 'BlackZyme Plus is our vegan botanical fermented enzyme blend supporting comfortable digestion and daily metabolic vitality.',
      ja: 'ヴィーガン認証の植物性複合発酵酵素、ブラックザイムプラスです。毎日の健やかな消化とリズムを支えます。',
      'zh-TW': '黑酵素 BlackZyme Plus 為純素認證植物複合發酵酵素，溫和幫助消化並維持每日活力。',
    },
  },
  {
    id: 'wave-fit',
    wing: 'health',
    images: ['./products/wave-fit.png'],
    glbUrl: './models/wave-fit.glb',
    purchaseUrl: 'https://www.wakekor.co.kr/kr/shopping/shopping.php?smode=category_detail&id=A00201&part_code=4',
    priceLabel: '₩132,000',
    accentColor: '#38bdf8',
    pedestalX: 26.5,
    pedestalY: 68.8,
    displayWidthPx: 140,
    isPedestalFeatured: true,
    name: {
      ko: '웨이크 웨이브 핏',
      en: 'WAKE WAVE FIT',
      ja: 'ウェイク ウェーブフィット',
      'zh-TW': 'WAKE WAVE FIT 輕盈波浪飲',
    },
    subtitle: {
      ko: '건강식품관 · NEW WAVE, NEW BALANCE',
      en: 'HEALTH WING · 120mL × 24 packs',
      ja: '健康食品館 · デイリーウェルネスドリンク',
      'zh-TW': '健康食品館 · 輕盈平衡波浪飲',
    },
    description: {
      ko: '천연유래 추출물과 9kcal 저칼로리 포뮬러로 아침 운동 후 가벼운 라인업과 에너지 밸런스를 완성하는 웰니스 드링크.',
      en: 'Light 9 kcal post-workout wellness drink with natural botanical extracts for a balanced, vibrant daily rhythm.',
      ja: '天然由来エキス配合・1包9kcalの軽やかなウェルネスドリンク。朝の運動後のバランスケアに。',
      'zh-TW': '天然植物萃取與輕盈 9 大卡配方，晨間運動後喝一包，打造輕盈平衡的活力節奏。',
    },
    fairyNote: {
      ko: '천연 유래 추출물과 9kcal 저칼로리 포뮬러로 아침 운동 후 가벼운 밸런스를 돕는 웨이크 웨이브 핏입니다.',
      en: 'WAKE WAVE FIT is a light 9 kcal botanical wellness drink crafted for post-workout balance.',
      ja: '1包9kcalの軽やかな植物エキス配合ドリンク、ウェイク ウェーブフィットです。',
      'zh-TW': 'WAKE WAVE FIT 採用天然植物萃取與輕盈 9 大卡配方，為晨間運動後帶來平衡活力。',
    },
  },
  {
    id: 'cleanzyme',
    wing: 'health',
    images: ['./products/cleanzyme-1.png', './products/cleanzyme-2.png'],
    glbUrl: './models/cleanzyme.glb',
    purchaseUrl: 'https://www.wakekor.co.kr/kr/shopping/shopping.php?smode=category_detail&id=A00200&part_code=4',
    priceLabel: '₩132,000',
    accentColor: '#2dd4bf',
    pedestalX: 37.8,
    pedestalY: 68.8,
    displayWidthPx: 144,
    isPedestalFeatured: true,
    name: {
      ko: '웨이크 클린자임',
      en: 'WAKE CLEAN ZYME',
      ja: 'ウェイク クリーンザイム',
      'zh-TW': 'WAKE CLEAN ZYME 淨化酵素飲',
    },
    subtitle: {
      ko: '건강식품관 · 식물 유래 효소 클렌즈',
      en: 'HEALTH WING · Plant Enzyme Cleanse',
      ja: '健康食品館 · 植物由来酵素クレンズ',
      'zh-TW': '健康食品館 · 植物酵素淨化飲',
    },
    description: {
      ko: '산야초·과채류 등 식물성 원료에서 유래한 효소로 가볍게 마시며 몸속 비움을 돕는 웨이크코리아 대표 데일리 클렌즈 드링크.',
      en: 'Core of the Emptying Program — refreshing daily enzyme cleanse crafted from wild herbs and fruit-vegetable ferments.',
      ja: '山野草や果菜類などの植物由来酵素で、軽やかな毎日のクレンズをサポートする代表ドリンク。',
      'zh-TW': '淨空體驗計畫核心！嚴選山野草與蔬果發酵植物酵素，每日輕鬆飲用。',
    },
    fairyNote: {
      ko: '산야초와 과채류 식물 유래 효소를 담아 매일 산뜻한 비움을 돕는 웨이크 클린자임입니다.',
      en: 'WAKE CLEAN ZYME blends wild herbs and botanical enzymes to support a refreshing daily inner cleanse.',
      ja: '山野草や果菜類由来の植物酵素で毎日の軽やかなクレンズを助ける、ウェイク クリーンザイムです。',
      'zh-TW': 'WAKE CLEAN ZYME 嚴選山野草與蔬果發酵植物酵素，幫助每日清爽淨化。',
    },
  },
  {
    id: 'wayxel-cream',
    wing: 'beauty',
    images: ['./products/wayxel-cream.png'],
    glbUrl: './models/wayxel-cream.glb',
    purchaseUrl: 'https://www.wakekor.co.kr/kr/shopping/shopping.php?smode=category_detail&id=A00164&part_code=5',
    priceLabel: '₩92,400',
    accentColor: '#a78bfa',
    pedestalX: 63.3,
    pedestalY: 68.8,
    displayWidthPx: 122,
    isPedestalFeatured: true,
    name: {
      ko: '웨이셀 배리어 리페어 크림',
      en: 'WAYXEL Barrier Repair Cream',
      ja: 'ウェイセル バリアリペアクリーム',
      'zh-TW': 'WAYXEL 屏障修護霜',
    },
    subtitle: {
      ko: '뷰티관 · WAKE Phyto VENO PDRN 50mL',
      en: 'BEAUTY WING · Phyto VENO PDRN 50mL',
      ja: 'ビューティー館 · Phyto VENO PDRN 50mL',
      'zh-TW': '美妝保養館 · Phyto VENO PDRN 50mL',
    },
    description: {
      ko: '식물성 VENO PDRN과 Bee.FENCE™ 성분이 피부 장벽을 부드럽게 감싸고 탄탄하게 케어해 주는 뷰티관 시그니처 리페어 크림.',
      en: 'Silky violet-tinted barrier repair cream powered by Phyto VENO PDRN and Bee.FENCE™ to calm and fortify skin.',
      ja: '植物由来VENO PDRNとBee.FENCE™が肌バリアをやさしく包み込み、健やかに整えるリペアクリーム。',
      'zh-TW': '結合植物性 VENO PDRN 與 Bee.FENCE™，溫柔包覆並強韌修護肌膚屏障。',
    },
    fairyNote: {
      ko: '식물성 VENO PDRN 성분이 피부 장벽을 부드럽게 감싸 탄탄하게 가꾸어 주는 웨이셀 배리어 리페어 크림입니다.',
      en: 'WAYXEL Barrier Repair Cream gently fortifies and calms the skin barrier with Phyto VENO PDRN.',
      ja: '植物由来の成分が肌バリアをやさしく整える、ウェイセル バリアリペアクリームです。',
      'zh-TW': 'WAYXEL 屏障修護霜結合植物性修護成分，溫柔包覆並強韌肌膚屏障。',
    },
  },
  {
    id: 'wayxel-booster',
    wing: 'beauty',
    images: ['./products/wayxel-booster.png'],
    glbUrl: './models/wayxel-booster.glb',
    purchaseUrl: 'https://www.wakekor.co.kr/kr/shopping/shopping.php?smode=category_detail&id=A00165&part_code=5',
    priceLabel: '₩79,200',
    accentColor: '#60a5fa',
    pedestalX: 77.6,
    pedestalY: 68.8,
    displayWidthPx: 108,
    isPedestalFeatured: true,
    name: {
      ko: '웨이셀 시그널 부스터',
      en: 'WAYXEL Signal Booster',
      ja: 'ウェイセル シグナルブースター',
      'zh-TW': 'WAYXEL 肌底喚活精華',
    },
    subtitle: {
      ko: '뷰티관 · Triple Hyaluronic 100mL',
      en: 'BEAUTY WING · Triple Hyaluronic 100mL',
      ja: 'ビューティー館 · トリプルヒアルロン酸 100mL',
      'zh-TW': '美妝保養館 · 三重玻尿酸 100mL',
    },
    description: {
      ko: 'WAKE Phyto VENO PDRN과 3중 히알루론산 복합체가 피부 깊숙이 투명한 수분 광채 신호를 깨워주는 뷰티관 퍼스트 부스터.',
      en: 'Crystal-clear first-step essence uniting Phyto VENO PDRN with Triple Hyaluronic Complex for luminous hydration.',
      ja: 'Phyto VENO PDRNとトリプルヒアルロン酸が角質層まで透明感あふれる潤いを届けるブースター。',
      'zh-TW': '融合 Phyto VENO PDRN 與三重玻尿酸，為肌膚喚醒澄澈水潤光采。',
    },
    fairyNote: {
      ko: '3중 히알루론산 복합체로 피부 깊숙이 투명한 수분 광채를 채워 주는 웨이셀 시그널 부스터입니다.',
      en: 'WAYXEL Signal Booster unites Phyto VENO PDRN and Triple Hyaluronic Complex for deep luminous hydration.',
      ja: 'トリプルヒアルロン酸が角質層まで透明感あふれる潤いを届ける、ウェイセル シグナルブースターです。',
      'zh-TW': 'WAYXEL 肌底喚活精華融合三重玻尿酸，為肌膚喚醒澄澈水潤光采。',
    },
  },
];

// Build full catalog including ALL downloaded official wakekor.co.kr products
const OFFICIAL_LIST = officialRaw as RawOfficial[];

const OFFICIAL_ID_TO_FEATURED: Record<string, string> = {
  A00023: 'blackzyme',
  A00022: 'blackzyme',
  A00201: 'wave-fit',
  A00200: 'cleanzyme',
  A00177: 'cleanzyme',
  A00164: 'wayxel-cream',
  A00165: 'wayxel-booster',
};

const EXTRA_OFFICIAL_PRODUCTS: ProductItem[] = OFFICIAL_LIST.filter(
  (o) => !OFFICIAL_ID_TO_FEATURED[o.id],
).map((o) => ({
  id: o.id,
  wing: o.wing,
  images: [o.image],
  glbUrl: `./models/${o.id}.glb`,
  purchaseUrl: o.purchaseUrl,
  priceLabel: o.price || (o.wing === 'beauty' ? 'WAYXEL BEAUTY' : 'WAKE HEALTH'),
  accentColor: o.wing === 'beauty' ? '#c084fc' : '#2dd4bf',
  isPedestalFeatured: false,
  name: {
    ko: o.title,
    en: o.title,
    ja: o.title,
    'zh-TW': o.title,
  },
  subtitle: {
    ko: o.wing === 'beauty' ? '뷰티관 · 공식몰 정품 라인' : '건강식품관 · 공식몰 정품 라인',
    en: o.wing === 'beauty' ? 'BEAUTY WING · Official Line' : 'HEALTH WING · Official Line',
    ja: o.wing === 'beauty' ? 'ビューティー館 · 公式ライン' : '健康食品館 · 公式ライン',
    'zh-TW': o.wing === 'beauty' ? '美妝保養館 · 官方正品' : '健康食品館 · 官方正品',
  },
  description: {
    ko: `웨이크코리아 공식몰 ${o.wing === 'beauty' ? '뷰티관' : '건강식품관'} 정품 — ${o.title}. 자세한 제품 정보 확인 후 공식몰에서 바로 구매하실 수 있습니다.`,
    en: `Official WAKE Korea ${o.wing === 'beauty' ? 'Beauty Wing' : 'Health Wing'} product — ${o.title}. View details and purchase directly from WAKE Korea.`,
    ja: `ウェイクコリア公式${o.wing === 'beauty' ? 'ビューティー館' : '健康食品館'}アイテム — ${o.title}。詳細をご確認のうえ公式ショップでご購入いただけます。`,
    'zh-TW': `WAKE Korea 官方${o.wing === 'beauty' ? '美妝保養館' : '健康食品館'}正品 — ${o.title}。查看詳情並直接前往官方商城購買。`,
  },
  fairyNote: {
    ko: `웨이크코리아 ${o.wing === 'beauty' ? '뷰티관' : '건강식품관'} 제품 ${o.title}입니다. 아래 구매 버튼으로 공식몰에서 바로 만나보실 수 있습니다.`,
    en: `${o.title} from the WAKE Korea ${o.wing === 'beauty' ? 'Beauty' : 'Health'} collection. Tap below to purchase directly.`,
    ja: `ウェイクコリア公式アイテムの${o.title}です。下のボタンから公式ショップでご購入いただけます。`,
    'zh-TW': `這是 WAKE Korea 的 ${o.title}，點選下方按鈕即可前往官方商城購買。`,
  },
}));

export const PRODUCTS: ProductItem[] = [...PEDESTAL_PRODUCTS, ...EXTRA_OFFICIAL_PRODUCTS];

// Curated Official wakekor.co.kr Framed Screens for remotion/three-screens (6 screens per wing or mixed)
const UNIQUE_OFFICIAL_SCREENS: OfficialScreenItem[] = [];
const seenTitles = new Set<string>();
// Prioritize the 7 products physically displayed on the Showroom mahogany tables so clicking ANY floating frame glides straight to its table!
const preferredOrder = [
  'A00200', // 웨이크클린자임 (Left Health table)
  'A00023', // 블랙자임+ (Left Health table)
  'A00201', // 웨이크웨이브핏 (Center Round Hero table)
  'A00164', // 웨이셀배리어리페어크림 (Right Beauty table)
  'A00165', // 웨이셀시그널부스터 (Right Beauty table)
  'A00163', // 웨이셀코어엑티브세럼 (Right Beauty table)
  'A00115', // 웨이크이뮨 (Left Health table)
];

for (const pid of preferredOrder) {
  const found = OFFICIAL_LIST.find((x) => x.id === pid);
  if (!found) continue;
  const cleanKey = found.title.replace(/\*2/g, '').trim();
  if (seenTitles.has(cleanKey)) continue;
  seenTitles.add(cleanKey);
  UNIQUE_OFFICIAL_SCREENS.push({
    id: found.id,
    wing: found.wing,
    title: found.title,
    price: found.price,
    image: found.image,
    purchaseUrl: found.purchaseUrl,
    linkedProductId: OFFICIAL_ID_TO_FEATURED[found.id] || found.id,
  });
}

export const THREE_SCREEN_ITEMS: OfficialScreenItem[] = UNIQUE_OFFICIAL_SCREENS;

export const ACADEMY_ITEMS: {
  id: string;
  csKey: 'detox' | 'plan' | 'company';
  label: Record<LangCode, string>;
  detail: Record<LangCode, string>;
}[] = [
  {
    id: 'empty-fill-wake',
    csKey: 'detox',
    label: {
      ko: '비움, 채움, 깨움',
      en: 'Empty, Fill, Awaken',
      ja: '空にする・満たす・目覚める',
      'zh-TW': '淨空、充盈、喚醒',
    },
    detail: {
      ko: '불필요한 노폐물을 비우고(비움), 와인코리아 30년 발효 바이오 영양으로 채우며(채움), 본연의 건강한 생명력과 의식을 깨우는(깨움) WAKE 3단계 철학.',
      en: 'WAKE’s 3-step philosophy: release inner burdens (Empty), replenish with 30-year WineKorea bio-fermentation (Fill), and awaken natural vitality (Awaken).',
      ja: '余分を手放し（空）、ワインコリア30年の発酵栄養で満たし（満）、本来の生命力を目覚めさせる（覚醒）3ステップ哲学。',
      'zh-TW': '釋放體內負擔（淨空）、以 WineKorea 三十年發酵生技滋養（充盈），喚醒身心本質活力（喚醒）的 WAKE 三階段哲學。',
    },
  },
  {
    id: 'compensation',
    csKey: 'plan',
    label: {
      ko: '보상플랜',
      en: 'Compensation Plan',
      ja: '報酬プラン',
      'zh-TW': '獎勵制度',
    },
    detail: {
      ko: '특수판매공제조합 등록의 투명하고 지속 가능한 파트너십 구조. 22만~330만 패키지·SV쇼핑몰·VIP관으로 건강한 라이프스타일 공유가 성장으로 이어집니다.',
      en: 'Transparent, sustainable partnership model with structured packages, SV Mall, and VIP Lounge where sharing wellness drives lasting growth.',
      ja: '透明で持続可能なパートナーシップ構造。SVショッピングモールやVIP館と連動し、健やかな暮らしの共有が確かな成長につながります。',
      'zh-TW': '透明且永續的夥伴共贏制度，結合 SV 商城與 VIP 館，讓分享健康生活自然轉化為穩健成長。',
    },
  },
  {
    id: 'vision',
    csKey: 'company',
    label: {
      ko: '웨이크코리아비전',
      en: 'WAKE Korea Vision',
      ja: 'ウェイクコリア・ビジョン',
      'zh-TW': 'WAKE Korea 願景',
    },
    detail: {
      ko: '“많은 사람들이 웃으며 희망을 꿈꾸고 더 나은 내일을 만들어 가도록.” 자연주의 과학과 근미래 웰니스 인프라로 글로벌 유니콘 웰니스 플랫폼으로 도약합니다.',
      en: '“Helping more people smile, dream with hope, and build a brighter tomorrow.” Uniting botanical science with near-future wellness infrastructure globally.',
      ja: '「多くの人々が笑顔で希望を夢見て、より良い明日を創る。」自然主義サイエンスと近未来ウェルネス基盤で世界へ羽ばたきます。',
      'zh-TW': '「讓更多人帶著笑容懷抱希望，共創更美好的明天。」結合自然主義科學與近未來養生基地邁向全球。',
    },
  },
];

export const UI_TEXT: Record<
  LangCode,
  {
    brand: string;
    skipOpening: string;
    replayOpening: string;
    doorCta: string;
    backToGallery: string;
    backToWellness: string;
    officialMall: string;
    buyNow: string;
    wingAll: string;
    wingHealth: string;
    wingBeauty: string;
    screensTitle: string;
    screensHint: string;
    screensReverse: string;
    modelBadge: string;
    modelReplayWire: string;
    modelDragHint: string;
    clickGalleryHint: string;
    clickShowroomHint: string;
    close: string;
    maniName: string;
    maniSub: string;
    voiceOn: string;
    voiceOff: string;
    askMani: string;
    micPress: string;
    micListening: string;
    micThinking: string;
    micWhisperLoad: string;
    micDenied: string;
    micPlaceholder: string;
    send: string;
    emptyingQuote: string;
    emptyingQuoteLines: [string, string, string];
    emptyingQuoteHi: string;
    exitToGallery: string;
    exitToWellness: string;
    liftedHint: string;
    liftedDetailsBtn: string;
    liftedPutDownBtn: string;
    rooms: Record<RoomId, { title: string; subtitle: string }>;
    categories: {
      id: 'showroom' | 'academy' | 'emptying';
      num: string;
      title: string;
      painting: string;
      frame: { left: number; top: number; width: number; height: number };
      plaqueX: number;
      plaqueY: number;
    }[];
    roomScript: Record<RoomId, string>;
    quickPrompts: string[];
  }
> = {
  ko: {
    brand: 'WAKE Korea',
    skipOpening: '입장하기',
    replayOpening: '오프닝 다시보기',
    doorCta: 'WAKE Korea 입장하기',
    backToGallery: '갤러리로',
    backToWellness: '웰니스 라운지로',
    officialMall: '공식몰',
    buyNow: '공식몰에서 구매하기',
    wingAll: '전체',
    wingHealth: '건강식품관',
    wingBeauty: '뷰티관 (WAYXEL)',
    screensTitle: 'WAKE KOREA',
    screensHint: '제품을 선택해 자세히 살펴보세요',
    screensReverse: '방향 전환',
    modelBadge: '제품 상세 보기',
    modelReplayWire: '다시 보기',
    modelDragHint: '드래그하여 제품을 돌려볼 수 있습니다',
    clickGalleryHint: '원하시는 공간을 선택해 입장하세요',
    clickShowroomHint: '건강식품관과 뷰티관의 제품을 선택해 보세요',
    close: '닫기',
    maniName: '도슨트 마니',
    maniSub: '웨이크코리아 4개국어 음성 안내',
    voiceOn: '음성 안내',
    voiceOff: '음성 꺼짐',
    askMani: '음성 질문',
    micPress: '마이크를 누르고 말씀해 주세요',
    micListening: '듣고 있습니다...',
    micThinking: '답변을 준비하고 있습니다...',
    micWhisperLoad: '음성 인식을 준비하고 있습니다...',
    micDenied: '마이크 권한을 허용해 주세요 (아래 입력창으로도 질문 가능)',
    micPlaceholder: '궁금한 내용을 입력하거나 말씀해 주세요...',
    send: '전송',
    emptyingQuote:
      '정기적인 몸속 청소는 나의 삶을 바꿉니다. 가벼워지고 깨끗해진 몸은 정신을 깨우고, 라이프스타일의 변화를 가져다 줄것입니다.',
    emptyingQuoteLines: [
      '정기적인 몸속 청소는 나의 삶을 바꿉니다.',
      '가벼워지고 깨끗해진 몸은 정신을 깨우고,',
      '라이프스타일의 변화를 가져다 줄것입니다.',
    ],
    emptyingQuoteHi: '몸속 청소는 정신을 깨우고 변화를',
    exitToGallery: '갤러리로 나가기',
    exitToWellness: '웰니스 라운지로 나가기',
    liftedHint: '드래그하여 위·아래·옆면을 돌려 보세요 · 제품을 한 번 더 클릭하면 설명이 열립니다',
    liftedDetailsBtn: '상세 설명 · 구매',
    liftedPutDownBtn: '내려놓기',
    rooms: {
      wellness: { title: '웰니스 라운지', subtitle: '아침 운동 후 웨이크핏과 함께하는 웰니스 공간' },
      gallery: { title: '브랜드 갤러리', subtitle: '웨이크코리아의 3가지 브랜드 공간' },
      showroom: { title: '1. 웰니스제품 쇼룸', subtitle: '건강식품관 · 뷰티관' },
      academy: { title: '2. 비즈니스 아카데미', subtitle: '비움, 채움, 깨움 · 보상플랜 · 웨이크코리아비전' },
      emptying: { title: '3. 비움 프로그램', subtitle: '숙소와 건식 사우나 리트리트' },
    },
    categories: [
      {
        id: 'showroom',
        num: '01',
        title: '1. 웰니스제품 쇼룸',
        painting: 'WELLNESS SHOWROOM',
        frame: { left: 17.5, top: 36.0, width: 18.6, height: 27.2 },
        plaqueX: 26.8,
        plaqueY: 64.8,
      },
      {
        id: 'academy',
        num: '02',
        title: '2. 비즈니스 아카데미',
        painting: 'BUSINESS ACADEMY',
        frame: { left: 42.5, top: 33.3, width: 15.0, height: 32.5 },
        plaqueX: 50.0,
        plaqueY: 67.4,
      },
      {
        id: 'emptying',
        num: '03',
        title: '3. 비움 프로그램',
        painting: 'EMPTYING PROGRAM',
        frame: { left: 63.9, top: 36.0, width: 18.6, height: 27.2 },
        plaqueX: 73.2,
        plaqueY: 64.8,
      },
    ],
    roomScript: {
      wellness:
        '안녕하세요, 마니입니다. 웨이크코리아 웰니스 라운지에 오신 것을 환영해요. 웨이크핏 한 잔으로 상쾌한 아침을 시작해 보세요. 웨이크코리아 문을 터치하면 문이 열리고, 다른 곳을 터치하면 라운지를 둘러볼 수 있어요.',
      gallery:
        '브랜드 갤러리에 오신 것을 환영해요. 왼쪽 고흐의 별이 빛나는 밤은 1번 웰니스제품 쇼룸이에요. 건강식품관과 뷰티관에서 웨이크코리아 제품을 살펴보고 구매할 수 있어요. 가운데 해바라기는 2번 비즈니스 아카데미예요. 비움·채움·깨움, 보상플랜, 웨이크코리아 비전을 배울 수 있어요. 오른쪽 사이프러스가 있는 밀밭은 3번 비움 프로그램이에요. 숙소와 건식 사우나에서 정기적인 몸속 청소를 경험할 수 있어요. 그림이나 아래 이름표를 눌러 원하는 공간으로 들어가 보세요.',
      showroom:
        '웰니스제품 쇼룸입니다. 왼쪽 건강식품관과 오른쪽 뷰티관으로 나누어져 있어요. 궁금한 제품을 선택하시면 자세한 안내와 구매를 도와드릴게요.',
      academy:
        '비즈니스 아카데미입니다. 비움·채움·깨움, 보상플랜, 웨이크코리아 비전을 확인하실 수 있어요. 관심 있는 주제를 선택해 보세요.',
      emptying:
        '비움 프로그램 공간입니다. 정기적인 몸속 청소는 나의 삶을 바꿉니다. 가벼워지고 깨끗해진 몸은 정신을 깨우고, 라이프스타일의 변화를 가져다 줄것입니다.',
    },
    quickPrompts: ['쇼룸', '아카데미', '비움 프로그램', '클린자임', '보상플랜'],
  },
  en: {
    brand: 'WAKE Korea',
    skipOpening: 'Enter',
    replayOpening: 'Replay Intro',
    doorCta: 'Enter WAKE Korea',
    backToGallery: 'Gallery',
    backToWellness: 'Wellness Lounge',
    officialMall: 'Official Shop',
    buyNow: 'Shop Now',
    wingAll: 'All',
    wingHealth: 'Health Food Wing',
    wingBeauty: 'Beauty Wing (WAYXEL)',
    screensTitle: 'WAKE KOREA',
    screensHint: 'Select any product to inspect details',
    screensReverse: 'Reverse',
    modelBadge: 'Product View',
    modelReplayWire: 'Replay',
    modelDragHint: 'Drag to rotate product',
    clickGalleryHint: 'Select a space to enter',
    clickShowroomHint: 'Explore Health Food Wing & Beauty Wing',
    close: 'Close',
    maniName: 'Docent Mani',
    maniSub: 'WAKE Korea Multilingual Voice Guide',
    voiceOn: 'Voice Guide',
    voiceOff: 'Voice Off',
    askMani: 'Ask by Voice',
    micPress: 'Press the mic and speak',
    micListening: 'Listening...',
    micThinking: 'Preparing response...',
    micWhisperLoad: 'Preparing voice recognition...',
    micDenied: 'Please allow mic access (or type below)',
    micPlaceholder: 'Ask Mani by voice or text...',
    send: 'Send',
    emptyingQuote:
      'Regular inner cleansing transforms your life. A lighter, purified body awakens the mind, and brings a true lifestyle transformation.',
    emptyingQuoteLines: [
      'Regular inner cleansing transforms your life.',
      'A lighter, purified body awakens the mind,',
      'and brings a true lifestyle transformation.',
    ],
    emptyingQuoteHi: 'inner cleansing awakens mind lifestyle transformation',
    exitToGallery: 'Exit to Gallery',
    exitToWellness: 'Exit to Wellness Lounge',
    liftedHint: 'Drag to rotate top, bottom & sides · Click product again for details',
    liftedDetailsBtn: 'Details & Shop',
    liftedPutDownBtn: 'Place Down',
    rooms: {
      wellness: { title: 'Wellness Lounge', subtitle: 'Morning refreshment with WAKE Fit' },
      gallery: { title: 'Brand Gallery', subtitle: 'Three signature spaces of WAKE Korea' },
      showroom: { title: '1. Wellness Product Showroom', subtitle: 'Health Food Wing · Beauty Wing' },
      academy: { title: '2. Business Academy', subtitle: 'Empty, Fill, Awaken · Compensation Plan · Vision' },
      emptying: { title: '3. Emptying Program', subtitle: 'Forest lake villas & cedar dry sauna retreat' },
    },
    categories: [
      {
        id: 'showroom',
        num: '01',
        title: '1. Wellness Product Showroom',
        painting: 'WELLNESS SHOWROOM',
        frame: { left: 17.5, top: 36.0, width: 18.6, height: 27.2 },
        plaqueX: 26.8,
        plaqueY: 64.8,
      },
      {
        id: 'academy',
        num: '02',
        title: '2. Business Academy',
        painting: 'BUSINESS ACADEMY',
        frame: { left: 42.5, top: 33.3, width: 15.0, height: 32.5 },
        plaqueX: 50.0,
        plaqueY: 67.4,
      },
      {
        id: 'emptying',
        num: '03',
        title: '3. Emptying Program',
        painting: 'EMPTYING PROGRAM',
        frame: { left: 63.9, top: 36.0, width: 18.6, height: 27.2 },
        plaqueX: 73.2,
        plaqueY: 64.8,
      },
    ],
    roomScript: {
      wellness:
        'Hello, I am Mani. Welcome to the WAKE Korea Wellness Lounge. Start a refreshing morning with WAKE Fit. Tap the WAKE Korea door to open it, or tap anywhere else to look around the lounge.',
      gallery:
        'Welcome to the Brand Gallery. On the left, Van Gogh’s The Starry Night is Space 1, the Wellness Product Showroom, where you can explore and buy WAKE Korea health and beauty products. In the center, Sunflowers is Space 2, the Business Academy, covering Empty Fill Awaken, the Compensation Plan, and the WAKE Korea Vision. On the right, Wheatfield with Cypresses is Space 3, the Emptying Program, with retreat lodges and a dry sauna for regular inner cleansing. Tap a painting or its nameplate to enter.',
      showroom:
        'Welcome to the Wellness Product Showroom, featuring our Health Food Wing on the left and Beauty Wing on the right. Select any product for details and direct purchase.',
      academy:
        'Welcome to the Business Academy. Explore Empty Fill Awaken, our Compensation Plan, and WAKE Korea Vision.',
      emptying:
        'Welcome to the Emptying Program retreat. Regular inner cleansing transforms your life. A lighter, purified body awakens the mind and lets you experience a true lifestyle transformation.',
    },
    quickPrompts: ['Showroom', 'Business Academy', 'Emptying Program', 'CleanZyme', 'Compensation Plan'],
  },
  ja: {
    brand: 'WAKE Korea',
    skipOpening: '入場する',
    replayOpening: 'オープニング再生',
    doorCta: 'WAKE Korea へ入場',
    backToGallery: 'ギャラリーへ',
    backToWellness: 'ウェルネスラウンジへ',
    officialMall: '公式ショップ',
    buyNow: '公式ショップで購入する',
    wingAll: '全体',
    wingHealth: '健康食品館',
    wingBeauty: 'ビューティー館 (WAYXEL)',
    screensTitle: 'WAKE KOREA',
    screensHint: '製品をクリックして詳細をご確認ください',
    screensReverse: '方向切替',
    modelBadge: '製品詳細',
    modelReplayWire: 'もう一度見る',
    modelDragHint: 'ドラッグして製品を回転できます',
    clickGalleryHint: 'ご希望の空間を選択してください',
    clickShowroomHint: '健康食品館・ビューティー館の製品をご覧ください',
    close: '閉じる',
    maniName: 'ドーセント・マニ',
    maniSub: 'ウェイクコリア 4言語音声ガイド',
    voiceOn: '音声案内',
    voiceOff: '音声オフ',
    askMani: '音声で質問',
    micPress: 'マイクを押してお話しください',
    micListening: '聴き取っています...',
    micThinking: '回答を準備しています...',
    micWhisperLoad: '音声認識を準備しています...',
    micDenied: 'マイク権限を許可してください（下の入力欄からも質問できます）',
    micPlaceholder: 'ご質問を入力またはお話しください...',
    send: '送信',
    emptyingQuote:
      '定期的な体内のクレンズはあなたの人生を変えます。軽やかで澄みわたる体は精神を目覚めさせ、ライフスタイルの変化をもたらします。',
    emptyingQuoteLines: [
      '定期的な体内のクレンズはあなたの人生を変えます。',
      '軽やかで澄みわたる体は精神を目覚めさせ、',
      'ライフスタイルの変化をもたらします。',
    ],
    emptyingQuoteHi: 'クレンズは 精神を目覚めさせ 変化をもたらします',
    exitToGallery: 'ギャラリーへ戻る',
    exitToWellness: 'ウェルネスラウンジへ戻る',
    liftedHint: 'ドラッグで上下・側面を回転 · 製品をもう一度クリックすると説明が開きます',
    liftedDetailsBtn: '詳細・購入',
    liftedPutDownBtn: '戻す',
    rooms: {
      wellness: { title: 'ウェルネスラウンジ', subtitle: '朝の運動後にウェイクフィットと過ごす空間' },
      gallery: { title: 'ブランドギャラリー', subtitle: 'ウェイクコリアの3つの空間' },
      showroom: { title: '1. ウェルネス製品ショールーム', subtitle: '健康食品館 · ビューティー館' },
      academy: { title: '2. ビジネスアカデミー', subtitle: '空・満・覚醒 · 報酬プラン · ウェイクコリア・ビジョン' },
      emptying: { title: '3. ビウムプログラム', subtitle: '森の湖畔ヴィラとドライサウナのリトリート' },
    },
    categories: [
      {
        id: 'showroom',
        num: '01',
        title: '1. ウェルネス製品ショールーム',
        painting: 'WELLNESS SHOWROOM',
        frame: { left: 17.5, top: 36.0, width: 18.6, height: 27.2 },
        plaqueX: 26.8,
        plaqueY: 64.8,
      },
      {
        id: 'academy',
        num: '02',
        title: '2. ビジネスアカデミー',
        painting: 'BUSINESS ACADEMY',
        frame: { left: 42.5, top: 33.3, width: 15.0, height: 32.5 },
        plaqueX: 50.0,
        plaqueY: 67.4,
      },
      {
        id: 'emptying',
        num: '03',
        title: '3. ビウムプログラム',
        painting: 'EMPTYING PROGRAM',
        frame: { left: 63.9, top: 36.0, width: 18.6, height: 27.2 },
        plaqueX: 73.2,
        plaqueY: 64.8,
      },
    ],
    roomScript: {
      wellness:
        'こんにちは、マニです。ウェイクコリア・ウェルネスラウンジへようこそ。ウェイクフィットで爽やかな朝を始めましょう。ウェイクコリアの扉をタッチすると扉が開き、ほかの場所をタッチするとラウンジを見て回れます。',
      gallery:
        'ブランドギャラリーへようこそ。左のゴッホ『星月夜』は1番、ウェルネス製品ショールームです。健康食品館とビューティー館でウェイクコリアの製品をご覧いただき、ご購入いただけます。中央の『ひまわり』は2番、ビジネスアカデミーです。空・満・覚醒、報酬プラン、ウェイクコリア・ビジョンを学べます。右の『糸杉のある麦畑』は3番、ビウムプログラムです。宿泊棟と乾式サウナで定期的な体内クレンズを体験できます。絵か下の名札をタッチして、お好きな空間へお進みください。',
      showroom:
        'ウェルネス製品ショールームです。左が健康食品館、右がビューティー館となっております。気になる製品を選ぶと詳細とご購入へご案内します。',
      academy:
        'ビジネスアカデミーです。空・満・覚醒、報酬プラン、ウェイクコリア・ビジョンをご覧いただけます。',
      emptying:
        'ビウムプログラムの空間です。定期的な体内のクレンズがあなたの人生を変えます。軽やかで澄みわたる体は精神を目覚めさせ、ライフスタイルの変化を体験してください。',
    },
    quickPrompts: ['ショールーム', 'アカデミー', 'ビウムプログラム', 'クリーンザイム', '報酬プラン'],
  },
  'zh-TW': {
    brand: 'WAKE Korea',
    skipOpening: '立即進入',
    replayOpening: '重播片頭',
    doorCta: '進入 WAKE Korea',
    backToGallery: '返回藝廊',
    backToWellness: '返回養生空間',
    officialMall: '官方商城',
    buyNow: '前往官方商城購買',
    wingAll: '全部',
    wingHealth: '健康食品館',
    wingBeauty: '美妝保養館 (WAYXEL)',
    screensTitle: 'WAKE KOREA',
    screensHint: '點選產品查看詳情',
    screensReverse: '切換方向',
    modelBadge: '產品詳情',
    modelReplayWire: '重新預覽',
    modelDragHint: '拖曳即可旋轉檢視產品',
    clickGalleryHint: '請選擇您想參觀的空間',
    clickShowroomHint: '探索健康食品館與美妝保養館產品',
    close: '關閉',
    maniName: '導覽員馬尼',
    maniSub: 'WAKE Korea 四國語言導覽',
    voiceOn: '語音導覽',
    voiceOff: '語音關閉',
    askMani: '語音提問',
    micPress: '按下麥克風開始說話',
    micListening: '正在聆聽...',
    micThinking: '正在準備回覆...',
    micWhisperLoad: '正在準備語音辨識...',
    micDenied: '請允許麥克風權限（也可以在下方打字提問）',
    micPlaceholder: '請輸入或說出您的問題...',
    send: '傳送',
    emptyingQuote:
      '定期的體內淨化將改變您的人生。變得輕盈潔淨的身體能喚醒心靈，為您帶來生活方式的美好蛻變。',
    emptyingQuoteLines: [
      '定期的體內淨化將改變您的人生。',
      '變得輕盈潔淨的身體能喚醒心靈，',
      '為您帶來生活方式的美好蛻變。',
    ],
    emptyingQuoteHi: '體內淨化 喚醒心靈 美好蛻變',
    exitToGallery: '返回品牌藝廊',
    exitToWellness: '返回養生空間',
    liftedHint: '拖曳可上下左右 360° 細看 · 再次點擊產品查看詳細介紹與購買',
    liftedDetailsBtn: '產品詳情與購買',
    liftedPutDownBtn: '放回桌面',
    rooms: {
      wellness: { title: '養生空間', subtitle: '晨間運動後品味 WAKE Fit 的療癒空間' },
      gallery: { title: '品牌藝廊', subtitle: 'WAKE Korea 三大主題空間' },
      showroom: { title: '1. 養生產品展示廳', subtitle: '健康食品館 · 美妝保養館' },
      academy: { title: '2. 商業學院', subtitle: '淨空、充盈、喚醒 · 獎勵制度 · WAKE Korea 願景' },
      emptying: { title: '3. 淨空體驗計畫', subtitle: '森林湖畔獨棟宿所與乾式桑拿' },
    },
    categories: [
      {
        id: 'showroom',
        num: '01',
        title: '1. 養生產品展示廳',
        painting: 'WELLNESS SHOWROOM',
        frame: { left: 17.5, top: 36.0, width: 18.6, height: 27.2 },
        plaqueX: 26.8,
        plaqueY: 64.8,
      },
      {
        id: 'academy',
        num: '02',
        title: '2. 商業學院',
        painting: 'BUSINESS ACADEMY',
        frame: { left: 42.5, top: 33.3, width: 15.0, height: 32.5 },
        plaqueX: 50.0,
        plaqueY: 67.4,
      },
      {
        id: 'emptying',
        num: '03',
        title: '3. 淨空體驗計畫',
        painting: 'EMPTYING PROGRAM',
        frame: { left: 63.9, top: 36.0, width: 18.6, height: 27.2 },
        plaqueX: 73.2,
        plaqueY: 64.8,
      },
    ],
    roomScript: {
      wellness:
        '您好，我是馬尼。歡迎來到 WAKE Korea 養生空間。用一杯 WAKE Fit 開啟清爽的早晨吧。輕觸 WAKE Korea 大門即可開門，輕觸其他地方就能參觀整個空間。',
      gallery:
        '歡迎來到品牌藝廊。左邊梵谷的《星夜》是一號養生產品展示廳，可以在健康食品館與美妝保養館參觀並購買 WAKE Korea 產品。中間的《向日葵》是二號商業學院，可以了解淨空充盈喚醒、獎勵制度與 WAKE Korea 願景。右邊的《有柏樹的麥田》是三號淨空體驗計畫，可以在住宿小屋與乾式三溫暖體驗定期的體內淨化。點選畫作或下方名牌，即可進入想參觀的空間。',
      showroom:
        '歡迎來到養生產品展示廳，左側為健康食品館，右側為美妝保養館。點選產品即可查看詳情並前往購買。',
      academy:
        '歡迎來到商業學院。您可以在此了解淨空充盈喚醒、獎勵制度與 WAKE Korea 願景。',
      emptying:
        '歡迎來到淨空體驗計畫空間。定期的體內淨化將改變你的人生。變得輕盈潔淨的身體能喚醒心靈，親身體驗生活方式的美好蛻變。',
    },
    quickPrompts: ['展示廳', '商業學院', '淨空計畫', '淨化酵素', '獎勵制度'],
  },
};
