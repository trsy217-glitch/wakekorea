import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Mic, MicOff, Send, X, MessageCircle } from 'lucide-react';
import { LangCode, LANGUAGES, RoomId, UI_TEXT } from '../data/content';
import { ChatMessage, ManiPose } from '../hooks/useManiDocent';
import { useViewport } from '../hooks/useViewport';

interface ManiDocentWidgetProps {
  lang: LangCode;
  room: RoomId;
  pose: ManiPose;
  voiceOn: boolean;
  isPlaying: boolean;
  bubbleText: string;
  listening: boolean;
  sttStatus: string;
  messages: ChatMessage[];
  onChangeLang: (l: LangCode) => void;
  onToggleVoice: () => void;
  onReplayRoomVoice: () => void;
  onToggleMic: () => void;
  onSubmitQuestion: (q: string) => void;
  onNavigateRoom: (r: RoomId) => void;
  onSelectProduct: (pid: string) => void;
}

export const ManiDocentWidget: React.FC<ManiDocentWidgetProps> = ({
  lang,
  pose,
  voiceOn,
  isPlaying,
  bubbleText,
  listening,
  sttStatus,
  messages,
  onChangeLang,
  onToggleVoice,
  onReplayRoomVoice,
  onToggleMic,
  onSubmitQuestion,
  onNavigateRoom,
  onSelectProduct,
}) => {
  const { isMobile } = useViewport();
  const [bubbleOpen, setBubbleOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 768 : true));
  const [csModalOpen, setCsModalOpen] = useState(false);
  const [input, setInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const t = UI_TEXT[lang];

  useEffect(() => {
    setBubbleOpen(!isMobile);
  }, [isMobile]);

  useEffect(() => {
    if (csModalOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, csModalOpen]);

  return (
    <>
      {/* Bottom-Right Floating Fairy Mani Mascot + Responsive Speech Bubble */}
      <div
        style={{
          position: 'fixed',
          bottom: isMobile ? 'calc(env(safe-area-inset-bottom, 0px) + 10px)' : 18,
          right: isMobile ? 'calc(env(safe-area-inset-right, 0px) + 10px)' : 18,
          zIndex: 42,
          display: 'flex',
          alignItems: 'flex-end',
          gap: isMobile ? 0 : 10,
          pointerEvents: 'none',
        }}
      >
        {bubbleOpen && (
          <div
            className="glass-panel animate-fade-up"
            style={
              isMobile
                ? {
                    position: 'fixed',
                    left: 12,
                    right: 12,
                    bottom: 'calc(env(safe-area-inset-bottom, 0px) + 104px)',
                    pointerEvents: 'auto',
                    borderRadius: 20,
                    padding: '13px 15px',
                    background: 'rgba(14, 15, 14, 0.9)',
                    boxShadow: '0 20px 50px rgba(0,0,0,0.68)',
                  }
                : {
                    pointerEvents: 'auto',
                    width: 'min(330px, calc(100vw - 140px))',
                    borderRadius: 20,
                    padding: '13px 15px',
                    boxShadow: '0 20px 50px rgba(0,0,0,0.55)',
                    marginBottom: 8,
                  }
            }
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="lux-title" style={{ fontSize: 15, color: '#f3d99f' }}>🍇 {t.maniName}</span>
                {isPlaying && (
                  <div style={{ display: 'inline-flex', gap: 2.5, alignItems: 'center' }}>
                    <span className="sound-bar" style={{ animationDelay: '0s' }} />
                    <span className="sound-bar" style={{ animationDelay: '0.15s' }} />
                    <span className="sound-bar" style={{ animationDelay: '0.3s' }} />
                  </div>
                )}
              </div>
              <button
                onClick={() => setBubbleOpen(false)}
                aria-label={t.close}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'rgba(255,248,236,0.7)',
                  cursor: 'pointer',
                  padding: 2,
                }}
              >
                <X size={15} />
              </button>
            </div>

            <p style={{ fontSize: 12.6, lineHeight: 1.56, color: '#fdf6ea', marginBottom: 10 }}>{bubbleText}</p>

            {/* Quick 4-language toggle right inside Mani's bubble (just like winekorea!) */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 9 }}>
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => onChangeLang(l.code)}
                  style={{
                    padding: '3px 8px',
                    borderRadius: 999,
                    border: '1px solid rgba(228,195,130,0.35)',
                    background: lang === l.code ? '#e4c382' : 'rgba(255,255,255,0.06)',
                    color: lang === l.code ? '#16120e' : '#f3e8d6',
                    fontSize: 10.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={onReplayRoomVoice}
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(228,195,130,0.42)',
                  background: voiceOn ? 'rgba(228,195,130,0.18)' : 'rgba(255,255,255,0.06)',
                  color: '#fff6e8',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                }}
              >
                {voiceOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
                <span>{isPlaying ? '■ 정지' : t.voiceOn}</span>
              </button>

              <button
                onClick={() => setCsModalOpen(true)}
                style={{
                  flex: 1.15,
                  padding: '6px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(245,214,150,0.6)',
                  background: 'linear-gradient(135deg, #9d1e38, #6e1226)',
                  color: '#fff8ec',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                }}
              >
                <Mic size={13} />
                <span>{t.askMani}</span>
              </button>
            </div>
          </div>
        )}

        {/* Clickable Fairy Mani 4-Pose Character Image */}
        <button
          onClick={() => {
            if (!bubbleOpen) {
              setBubbleOpen(true);
              if (!isMobile) onReplayRoomVoice();
            } else {
              setCsModalOpen(true);
            }
          }}
          title={t.maniName}
          className="mani-float"
          style={{
            pointerEvents: 'auto',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            position: 'relative',
            width: isMobile ? 74 : 118,
            height: isMobile ? 86 : 136,
            padding: 0,
            flexShrink: 0,
          }}
        >
          <img
            src={`./mascot/mani_${pose}.png`}
            alt={t.maniName}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
          {!bubbleOpen && (
            <span
              style={{
                position: 'absolute',
                top: 2,
                right: 2,
                minWidth: 24,
                height: 24,
                padding: isPlaying ? '0 5px' : 0,
                borderRadius: 999,
                background: '#9d1e38',
                border: '1px solid #f2d291',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                color: '#fff',
              }}
            >
              {isPlaying ? (
                <>
                  <span className="sound-bar" style={{ height: 10, animationDelay: '0s' }} />
                  <span className="sound-bar" style={{ height: 10, animationDelay: '0.18s' }} />
                </>
              ) : (
                <MessageCircle size={12} />
              )}
            </span>
          )}
        </button>
      </div>

      {/* Mani Voice Help Desk Modal (Free STT Web Speech API + Whisper Fallback + Exact Mani Neural Voice) */}
      {csModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 75,
            background: 'rgba(8, 10, 9, 0.72)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: isMobile ? 'flex-end' : 'center',
            justifyContent: 'center',
            padding: isMobile ? '10px 10px calc(env(safe-area-inset-bottom, 0px) + 10px)' : 18,
          }}
          onClick={() => setCsModalOpen(false)}
        >
          <div
            className="glass-panel animate-fade-up"
            style={{
              width: 'min(520px, 100%)',
              maxHeight: isMobile ? '86dvh' : '88dvh',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 22,
              overflow: 'hidden',
              background: 'rgba(18, 16, 15, 0.96)',
              boxShadow: '0 28px 70px rgba(0,0,0,0.68)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with mani_hero.jpg */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '16px 18px',
                background: 'linear-gradient(135deg, rgba(141, 27, 52, 0.55), rgba(30, 22, 18, 0.92))',
                borderBottom: '1px solid rgba(228,195,130,0.28)',
              }}
            >
              <img
                src="./mascot/mani_hero.jpg"
                alt="Mani"
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 16,
                  objectFit: 'cover',
                  border: '1.5px solid rgba(244,211,138,0.7)',
                }}
              />
              <div style={{ flex: 1 }}>
                <div className="lux-title" style={{ fontSize: 19, color: '#f6e6c4' }}>{t.maniName}</div>
                <div style={{ fontSize: 11.5, color: '#ebd09a', marginTop: 2 }}>{t.maniSub}</div>
              </div>
              <button
                onClick={onToggleVoice}
                style={{
                  padding: '6px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(228,195,130,0.35)',
                  background: 'rgba(0,0,0,0.35)',
                  color: '#fff6e8',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11,
                }}
              >
                {voiceOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>
              <button
                onClick={() => setCsModalOpen(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  border: '1px solid rgba(255,255,255,0.2)',
                  background: 'rgba(255,255,255,0.06)',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Chat History */}
            <div
              style={{
                flex: 1,
                minHeight: 150,
                maxHeight: isMobile ? '36dvh' : 270,
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    justifyContent: m.who === 'user' ? 'flex-end' : 'flex-start',
                    gap: 8,
                    alignItems: 'flex-start',
                  }}
                >
                  {m.who === 'ai' && (
                    <img src="./mascot/mani_talk.png" alt="" style={{ width: 32, height: 32, objectFit: 'contain' }} />
                  )}
                  <div
                    style={{
                      maxWidth: '80%',
                      padding: '10px 13px',
                      borderRadius: 14,
                      fontSize: 13,
                      lineHeight: 1.55,
                      background: m.who === 'user' ? 'rgba(228,195,130,0.2)' : 'rgba(141,27,52,0.28)',
                      border: '1px solid rgba(228,195,130,0.24)',
                      color: '#fdf6ea',
                    }}
                  >
                    <div>{m.text}</div>
                    {m.targetRoom && (
                      <button
                        onClick={() => {
                          setCsModalOpen(false);
                          onNavigateRoom(m.targetRoom!);
                          if (m.targetProductId) onSelectProduct(m.targetProductId);
                        }}
                        style={{
                          marginTop: 7,
                          padding: '4px 10px',
                          borderRadius: 999,
                          border: '1px solid rgba(244,211,138,0.65)',
                          background: 'rgba(20,16,14,0.75)',
                          color: '#f5d696',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        → {t.rooms[m.targetRoom].title}
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* STT Microphone Control Row */}
            <div
              style={{
                padding: '12px 16px',
                borderTop: '1px solid rgba(228,195,130,0.2)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                background: 'rgba(255,255,255,0.03)',
              }}
            >
              <button
                onClick={onToggleMic}
                className={listening ? 'pulse-gold' : ''}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  border: '1.5px solid rgba(244,211,138,0.75)',
                  background: listening ? '#c92344' : 'linear-gradient(135deg, #8d1b34, #5c1022)',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {listening ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#fff6e6' }}>
                  {listening ? t.micListening : t.micPress}
                </div>
                <div style={{ fontSize: 11.5, color: '#e6c98e', marginTop: 2 }}>{sttStatus || t.maniSub}</div>
              </div>
            </div>

            {/* Quick Prompts + Text Input */}
            <div style={{ padding: '10px 16px 14px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 9 }}>
                {t.quickPrompts.map((qp) => (
                  <button
                    key={qp}
                    onClick={() => onSubmitQuestion(qp)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      border: '1px solid rgba(228,195,130,0.32)',
                      background: 'rgba(255,255,255,0.06)',
                      color: '#f5ead6',
                      fontSize: 11.5,
                      cursor: 'pointer',
                    }}
                  >
                    {qp}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!input.trim()) return;
                  onSubmitQuestion(input);
                  setInput('');
                }}
                style={{ display: 'flex', gap: 7 }}
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t.micPlaceholder}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    borderRadius: 11,
                    border: '1px solid rgba(228,195,130,0.32)',
                    background: 'rgba(0,0,0,0.42)',
                    color: '#fff7ea',
                    fontSize: isMobile ? 16 : 13,
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '9px 14px',
                    borderRadius: 11,
                    border: 'none',
                    background: '#e4c382',
                    color: '#17130e',
                    fontWeight: 700,
                    fontSize: 12.5,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Send size={14} />
                  <span>{t.send}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
