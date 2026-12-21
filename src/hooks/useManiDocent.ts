import { useCallback, useEffect, useRef, useState } from 'react';
import { LangCode, LANGUAGES, PRODUCTS, RoomId, UI_TEXT } from '../data/content';
import maniKbRaw from '../data/mani_kb.json';

export type ManiPose = 'idle' | 'wave' | 'talk' | 'cheer';

export interface ChatMessage {
  id: number;
  who: 'user' | 'ai';
  text: string;
  targetRoom?: RoomId;
  targetProductId?: string;
}

const MANI_KB = maniKbRaw as Record<LangCode, Record<string, string>>;

// Module-level singleton audio player + playback token so React StrictMode or rapid transitions NEVER produce double voice!
let SHARED_MANI_AUDIO: HTMLAudioElement | null = null;
let SHARED_PLAY_TOKEN = 0;
let LAST_PLAY_SRC = '';
let LAST_PLAY_AT = 0;

function getSharedManiAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!SHARED_MANI_AUDIO) {
    SHARED_MANI_AUDIO = new Audio();
    SHARED_MANI_AUDIO.preload = 'none';
  }
  return SHARED_MANI_AUDIO;
}

// Exact keyword language model ported from winekorea/web3d/wake/js/wake-main.js + new gallery/wellness intents
const KW_RULES: [string, RegExp, RoomId | null][] = [
  ['detox', /비움|해독|오장|장청소|사우나|숙소|신장|대장|소장|emptying|detox|cleans|sauna|cabin|villa|ビウム|デトックス|サウナ|淨空|排毒|桑拿|3번/i, 'emptying'],
  ['product', /쇼룸|제품|상품|구매|쇼핑|클린자임|블랙자임|웨이브|웨이셀|크림|부스터|showroom|product|shop|buy|enzyme|beauty|ショールーム|製品|展示廳|產品|1번/i, 'showroom'],
  ['plan', /보상|수당|플랜|직급|패키지|sv|vip|compens|bonus|commission|plan|報酬|獎勵|獎金/i, 'academy'],
  ['academy', /아카데미|교육|학습|강의|커리큘럼|비움.*채움|academy|course|learn|lecture|training|アカデミー|講義|學院|講堂|2번/i, 'academy'],
  ['company', /회사|웨이크|와인코리아|누구|비전|company|about|vision|wake|会社|ビジョン|公司|願景/i, 'academy'],
  ['train', /열차|기차|오시는|가는 ?길|교통|주소|위치|train|direction|address|列車|アクセス|火車|交通/i, null],
  ['metrics', /매출|회원 ?수|증감|성장|추이|revenue|growth|sales|member|売上|会員|營收/i, null],
  ['expand', /확장|해외|글로벌|expan|global|overseas|拡張|海外|擴展|全球/i, null],
  ['pref', /선호|인기|랭킹|popular|prefer|ranking|best|人気|ランキング|人氣/i, null],
  ['events', /이벤트|소식|세미나|행사|공지|event|news|seminar|promo|イベント|お知らせ|活動/i, null],
  ['cs', /고객센터|상담|배송|주문|마이오피스|문의|support|delivery|order|サポート|客服/i, null],
  ['hello', /안녕|반가|마니|hello|hi\b|hey|こんにちは|你好|哈囉/i, null],
];

interface SpeechRecResultList {
  length: number;
  [i: number]: { isFinal: boolean; 0: { transcript: string } };
}
interface SpeechRecEvent {
  results: SpeechRecResultList;
}
interface SpeechRecErrorEvent {
  error: string;
}
interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecEvent) => void) | null;
  onerror: ((e: SpeechRecErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface UseManiDocentProps {
  lang: LangCode;
  onNavigateRoom: (room: RoomId) => void;
  onSelectProduct: (productId: string) => void;
  onChangeLang: (lang: LangCode) => void;
}

export function useManiDocent({ lang, onNavigateRoom, onSelectProduct, onChangeLang }: UseManiDocentProps) {
  const [voiceOn, setVoiceOn] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [pose, setPose] = useState<ManiPose>('wave');
  const [bubbleText, setBubbleText] = useState(UI_TEXT[lang].roomScript.wellness);
  const [listening, setListening] = useState(false);
  const [sttStatus, setSttStatus] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, who: 'ai', text: MANI_KB[lang]?.hello || UI_TEXT[lang].roomScript.wellness },
  ]);

  const recRef = useRef<SpeechRecLike | null>(null);
  const recStopRef = useRef<(() => void) | null>(null);
  const forceWhisperRef = useRef(false);
  const whisperRef = useRef<((data: Float32Array, opts: { language: string; task: string }) => Promise<{ text?: string }>) | null>(null);
  const msgIdRef = useRef(2);

  useEffect(() => {
    return () => {
      SHARED_PLAY_TOKEN++;
      const a = getSharedManiAudio();
      if (a) {
        a.pause();
        a.onended = null;
        a.onerror = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopAudio = useCallback(() => {
    SHARED_PLAY_TOKEN++;
    const a = getSharedManiAudio();
    if (a) {
      a.pause();
      a.onended = null;
      a.onerror = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  }, []);

  const playMp3 = useCallback(
    (src: string, fallbackText: string, activeLang: LangCode, force = false) => {
      setBubbleText(fallbackText);
      if (!voiceOn && !force) return;
      const a = getSharedManiAudio();
      if (!a) return;

      // Guard against duplicate back-to-back calls for the exact same audio clip (e.g. StrictMode double-effect)
      const now = Date.now();
      if (!force && LAST_PLAY_SRC === src && now - LAST_PLAY_AT < 800 && !a.paused) {
        return;
      }

      stopAudio();
      const myToken = ++SHARED_PLAY_TOKEN;
      LAST_PLAY_SRC = src;
      LAST_PLAY_AT = now;

      setIsPlaying(true);
      setPose('talk');
      a.src = src;
      a.currentTime = 0;
      a.onended = () => {
        if (myToken !== SHARED_PLAY_TOKEN) return;
        setIsPlaying(false);
        setPose('cheer');
      };
      a.onerror = () => {
        if (myToken !== SHARED_PLAY_TOKEN) return;
        // Fallback to browser child-pitch speech synthesis only if static MP3 genuinely fails to load
        if ('speechSynthesis' in window && fallbackText) {
          window.speechSynthesis.cancel();
          const langMeta = LANGUAGES.find((l) => l.code === activeLang) || LANGUAGES[0];
          const u = new SpeechSynthesisUtterance(fallbackText.replace(/[①②③④⑤⑥⑦]/g, ''));
          u.lang = langMeta.bcp47;
          u.pitch = 1.45;
          u.rate = 1.04;
          u.onstart = () => {
            if (myToken !== SHARED_PLAY_TOKEN) return;
            setIsPlaying(true);
            setPose('talk');
          };
          u.onend = () => {
            if (myToken !== SHARED_PLAY_TOKEN) return;
            setIsPlaying(false);
            setPose('cheer');
          };
          u.onerror = () => {
            if (myToken !== SHARED_PLAY_TOKEN) return;
            setIsPlaying(false);
            setPose('idle');
          };
          window.speechSynthesis.speak(u);
        } else {
          setIsPlaying(false);
          setPose('idle');
        }
      };
      const playPromise = a.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            // If cancelled/superseded while play() promise was pending, immediately silence!
            if (myToken !== SHARED_PLAY_TOKEN) {
              a.pause();
            }
          })
          .catch(() => {
            if (myToken !== SHARED_PLAY_TOKEN) return;
            setIsPlaying(false);
            setPose('wave');
          });
      }
    },
    [voiceOn, stopAudio],
  );

  const speakRoom = useCallback(
    (room: RoomId, activeLang: LangCode = lang, force = false) => {
      const text = UI_TEXT[activeLang].roomScript[room];
      playMp3(`./audio/mani/${activeLang}/${room}.mp3`, text, activeLang, force);
    },
    [lang, playMp3],
  );

  const speakProduct = useCallback(
    (productId: string, activeLang: LangCode = lang, force = false) => {
      const prod = PRODUCTS.find((p) => p.id === productId);
      if (!prod) return;
      playMp3(`./audio/mani/${activeLang}/prod_${productId}.mp3`, prod.fairyNote[activeLang], activeLang, force);
    },
    [lang, playMp3],
  );

  const speakCSKey = useCallback(
    (csKey: string, textOverride?: string, activeLang: LangCode = lang, force = true) => {
      const text = textOverride || MANI_KB[activeLang]?.[csKey] || MANI_KB[activeLang]?.fallback || '';
      playMp3(`./audio/cs/${activeLang}/${csKey}.mp3`, text, activeLang, force);
    },
    [lang, playMp3],
  );

  const answerQuestion = useCallback(
    (rawQ: string) => {
      const q = rawQ.trim();
      if (!q) return;

      setMessages((prev) => [...prev, { id: msgIdRef.current++, who: 'user', text: q }]);
      setSttStatus(UI_TEXT[lang].micThinking);

      // 1. Language switch check
      if (/(english|영어|英語|英文)/i.test(q)) {
        onChangeLang('en');
        const txt = MANI_KB.en.hello;
        setMessages((prev) => [...prev, { id: msgIdRef.current++, who: 'ai', text: txt }]);
        setSttStatus('');
        setVoiceOn(true);
        speakCSKey('hello', txt, 'en', true);
        return;
      }
      if (/(japanese|일본어|日本語|日文)/i.test(q)) {
        onChangeLang('ja');
        const txt = MANI_KB.ja.hello;
        setMessages((prev) => [...prev, { id: msgIdRef.current++, who: 'ai', text: txt }]);
        setSttStatus('');
        setVoiceOn(true);
        speakCSKey('hello', txt, 'ja', true);
        return;
      }
      if (/(chinese|taiwan|중국어|대만|中文|台灣|繁體)/i.test(q)) {
        onChangeLang('zh-TW');
        const txt = MANI_KB['zh-TW'].hello;
        setMessages((prev) => [...prev, { id: msgIdRef.current++, who: 'ai', text: txt }]);
        setSttStatus('');
        setVoiceOn(true);
        speakCSKey('hello', txt, 'zh-TW', true);
        return;
      }
      if (/(korean|한국어|韓国語|韓文)/i.test(q)) {
        onChangeLang('ko');
        const txt = MANI_KB.ko.hello;
        setMessages((prev) => [...prev, { id: msgIdRef.current++, who: 'ai', text: txt }]);
        setSttStatus('');
        setVoiceOn(true);
        speakCSKey('hello', txt, 'ko', true);
        return;
      }

      // 2. Direct product mention -> jump to showroom & pick up product in Remotion!
      const productMatchers: [string, RegExp][] = [
        ['cleanzyme', /클린자임|clean\s?zyme|クリーンザイム|淨化酵素/i],
        ['blackzyme', /블랙자임|black\s?zyme|ブラックザイム|黑酵/i],
        ['wave-fit', /웨이브|웨이크핏|wave\s?fit|ウェーブ|波浪/i],
        ['wayxel-cream', /크림|배리어|cream|barrier|クリーム|修護霜/i],
        ['wayxel-booster', /부스터|시그널|booster|signal|ブースター|精華/i],
      ];
      for (const [pid, re] of productMatchers) {
        if (re.test(q)) {
          const prod = PRODUCTS.find((p) => p.id === pid)!;
          setMessages((prev) => [
            ...prev,
            { id: msgIdRef.current++, who: 'ai', text: prod.fairyNote[lang], targetRoom: 'showroom', targetProductId: pid },
          ]);
          setSttStatus('');
          setVoiceOn(true);
          onNavigateRoom('showroom');
          onSelectProduct(pid);
          speakProduct(pid, lang, true);
          return;
        }
      }

      // 3. Direct gallery / wellness mention
      if (/(고흐|갤러리|그림|gogh|gallery|ゴッホ|ギャラリー|梵谷|藝廊)/i.test(q)) {
        const txt = UI_TEXT[lang].roomScript.gallery;
        setMessages((prev) => [...prev, { id: msgIdRef.current++, who: 'ai', text: txt, targetRoom: 'gallery' }]);
        setSttStatus('');
        setVoiceOn(true);
        onNavigateRoom('gallery');
        speakRoom('gallery', lang, true);
        return;
      }
      if (/(오크통|웰니스|라운지|처음|wellness|lounge|ウェルネス|養生)/i.test(q)) {
        const txt = UI_TEXT[lang].roomScript.wellness;
        setMessages((prev) => [...prev, { id: msgIdRef.current++, who: 'ai', text: txt, targetRoom: 'wellness' }]);
        setSttStatus('');
        setVoiceOn(true);
        onNavigateRoom('wellness');
        speakRoom('wellness', lang, true);
        return;
      }

      // 4. WineKorea Mani KB exact keyword matching + neural CS MP3 playback
      for (const [key, re, targetRoom] of KW_RULES) {
        if (re.test(q)) {
          const txt = MANI_KB[lang]?.[key] || MANI_KB[lang]?.fallback || '';
          setMessages((prev) => [...prev, { id: msgIdRef.current++, who: 'ai', text: txt, targetRoom: targetRoom || undefined }]);
          setSttStatus('');
          setVoiceOn(true);
          if (targetRoom) onNavigateRoom(targetRoom);
          speakCSKey(key, txt, lang, true);
          return;
        }
      }

      const fb = MANI_KB[lang]?.fallback || '';
      setMessages((prev) => [...prev, { id: msgIdRef.current++, who: 'ai', text: fb }]);
      setSttStatus('');
      setVoiceOn(true);
      speakCSKey('fallback', fb, lang, true);
    },
    [lang, onChangeLang, onNavigateRoom, onSelectProduct, speakCSKey, speakProduct, speakRoom],
  );

  // Exact free STT from winekorea: Web Speech API -> Xenova/whisper-tiny in-browser fallback
  const toggleMic = useCallback(async () => {
    if (listening) {
      try {
        if (recRef.current) recRef.current.stop();
        else recStopRef.current?.();
      } catch {
        // ignore
      }
      return;
    }

    stopAudio();
    setSttStatus('');
    const langMeta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
    const t = UI_TEXT[lang];

    const SR =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecLike }).webkitSpeechRecognition;

    if (SR && !forceWhisperRef.current) {
      let finalText = '';
      let lastText = '';
      let fallbackToWhisper = false;
      const rec = new SR();
      rec.lang = langMeta.bcp47;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        let txt = '';
        for (let i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
        lastText = txt.trim();
        if (lastText) setSttStatus(`“${lastText}”`);
        if (e.results[e.results.length - 1].isFinal) finalText = lastText;
      };
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'audio-capture') setSttStatus(t.micDenied);
        else if (['network', 'service-not-allowed', 'language-not-supported'].includes(e.error)) {
          forceWhisperRef.current = true;
          fallbackToWhisper = true;
        }
      };
      rec.onend = () => {
        setListening(false);
        recRef.current = null;
        const spoken = (finalText || lastText).trim();
        if (spoken) answerQuestion(spoken);
        else if (fallbackToWhisper) void toggleMic();
      };
      recRef.current = rec;
      try {
        rec.start();
        setListening(true);
        setPose('wave');
      } catch {
        forceWhisperRef.current = true;
        void toggleMic();
      }
      return;
    }

    // Free in-browser Whisper fallback (identical to winekorea)
    const stream = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
    if (!stream) {
      setSttStatus(t.micDenied);
      return;
    }
    const mr = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    mr.onstop = async () => {
      stream.getTracks().forEach((tr) => tr.stop());
      setListening(false);
      recStopRef.current = null;
      try {
        if (!whisperRef.current) {
          setSttStatus(t.micWhisperLoad);
          const url = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.1.2';
          const mod = (await import(/* @vite-ignore */ url)) as {
            pipeline: (task: string, model: string) => Promise<(data: Float32Array, opts: { language: string; task: string }) => Promise<{ text?: string }>>;
          };
          whisperRef.current = await mod.pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny');
        }
        setSttStatus(t.micThinking);
        const ac = new AudioContext({ sampleRate: 16000 });
        const ab = await ac.decodeAudioData(await new Blob(chunks).arrayBuffer());
        const out = await whisperRef.current(ab.getChannelData(0), { language: langMeta.whisper, task: 'transcribe' });
        const spoken = (out?.text || '').trim();
        if (spoken) answerQuestion(spoken);
        else setSttStatus('');
      } catch {
        setSttStatus(t.micDenied);
      }
    };
    mr.start();
    setListening(true);
    setPose('wave');
    recStopRef.current = () => mr.stop();
    setTimeout(() => {
      if (mr.state === 'recording') mr.stop();
    }, 8000);
  }, [lang, listening, stopAudio, answerQuestion]);

  return {
    voiceOn,
    setVoiceOn,
    isPlaying,
    pose,
    setPose,
    bubbleText,
    listening,
    sttStatus,
    messages,
    stopAudio,
    speakRoom,
    speakProduct,
    speakCSKey,
    answerQuestion,
    toggleMic,
  };
}
