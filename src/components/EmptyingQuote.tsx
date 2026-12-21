import React, { useMemo } from 'react';
import { LangCode } from '../data/content';
import { useViewport } from '../hooks/useViewport';

interface EmptyingQuoteProps {
  lines: [string, string, string];
  hi: string;
  lang: LangCode;
}

const ACCENT_BAR = '#d8b068';
const ACCENT_HI = '#e8b86d';

/**
 * 3-line flowing poetic quote entrance:
 * - Pure GPU CSS keyframes for buttery-smooth 60fps streaming even while 3D WebGL loads!
 * - Strictly ONE line at a time, gliding smoothly to converge at center:
 *   Line 1: Left  -> Right -> Center (0.25s .. 1.70s)
 *   Line 2: Right -> Left  -> Center (1.65s .. 3.10s)
 *   Line 3: Left  -> Right -> Center (3.05s .. 4.50s)
 */
export const EmptyingQuote: React.FC<EmptyingQuoteProps> = ({ lines, hi, lang }) => {
  const { isMobile } = useViewport();
  const hiSet = useMemo(
    () =>
      new Set(
        hi
          .toLowerCase()
          .split(/\s+/)
          .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
          .filter(Boolean),
      ),
    [hi],
  );

  // Alternate directions: L->R, R->L, L->R converging cleanly at center one sentence at a time
  const animSpecs = [
    { name: 'wakeFlowFromLeft', delay: '0.25s' },
    { name: 'wakeFlowFromRight', delay: '1.65s' },
    { name: 'wakeFlowFromLeft', delay: '3.05s' },
  ];

  return (
    <div
      key={`${lang}-${lines[0]}`}
      style={{
        position: 'fixed',
        top: isMobile ? 'calc(env(safe-area-inset-top, 0px) + 72px)' : '12%',
        left: 0,
        right: 0,
        zIndex: 26,
        display: 'flex',
        justifyContent: 'center',
        padding: isMobile ? '0 14px' : '0 28px',
        pointerEvents: 'none',
      }}
    >
      <style>{`
        @keyframes wakeFlowFromLeft {
          0% {
            opacity: 0;
            transform: translate3d(-min(260px, 34vw), 0, 0);
            filter: blur(8px);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
            filter: blur(0px);
          }
        }
        @keyframes wakeFlowFromRight {
          0% {
            opacity: 0;
            transform: translate3d(min(260px, 34vw), 0, 0);
            filter: blur(8px);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
            filter: blur(0px);
          }
        }
        @keyframes wakeBarExpand {
          0% {
            opacity: 0;
            transform: scaleX(0);
          }
          100% {
            opacity: 1;
            transform: scaleX(1);
          }
        }
      `}</style>

      <div
        className="glass-panel"
        style={{
          width: 'min(920px, 100%)',
          padding: isMobile ? '18px 18px 20px' : '28px 40px 30px',
          borderRadius: isMobile ? 18 : 24,
          background: 'rgba(12, 19, 16, 0.56)',
          border: '1px solid rgba(244, 214, 152, 0.36)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.36)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        {/* Subtle centered gold accent bar expanding smoothly */}
        <div
          style={{
            width: isMobile ? 54 : 76,
            height: 2.5,
            borderRadius: 99,
            background: ACCENT_BAR,
            boxShadow: '0 0 12px rgba(228, 195, 130, 0.72)',
            marginBottom: isMobile ? 12 : 18,
            animation: 'wakeBarExpand 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.1s both',
          }}
        />

        {/* 3 lines flowing in one-by-one (L->R, R->L, L->R) and gathering gracefully at center */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: isMobile ? 8 : 10,
            textAlign: 'center',
          }}
        >
          {lines.map((line, idx) => {
            const spec = animSpecs[idx] || animSpecs[0];
            const tokens = line.split(/(\s+)/);
            return (
              <div
                key={idx}
                style={{
                  fontSize: isMobile ? 'clamp(0.96rem, 4.1vw, 1.24rem)' : 'clamp(1.25rem, 2.2vw, 1.82rem)',
                  fontWeight: 500,
                  lineHeight: isMobile ? 1.48 : 1.5,
                  color: '#f7f1e6',
                  textShadow: '0 4px 20px rgba(0,0,0,0.52)',
                  wordBreak: 'keep-all',
                  animation: `${spec.name} 1.45s cubic-bezier(0.16, 1, 0.3, 1) ${spec.delay} both`,
                  willChange: 'transform, opacity',
                }}
              >
                {tokens.map((tok, ti) => {
                  if (/^\s+$/.test(tok)) {
                    return (
                      <span key={ti} style={{ whiteSpace: 'pre' }}>
                        {tok}
                      </span>
                    );
                  }
                  const normalized = tok.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
                  const isHi = hiSet.has(normalized);
                  return (
                    <span key={ti} style={{ color: isHi ? ACCENT_HI : '#f7f1e6', fontWeight: isHi ? 700 : 500 }}>
                      {tok}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
