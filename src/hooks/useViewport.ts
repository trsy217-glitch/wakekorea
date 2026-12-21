import { useEffect, useState } from 'react';

export interface ViewportState {
  width: number;
  height: number;
  isMobile: boolean;
  isSmallMobile: boolean;
  isTablet: boolean;
  isPortrait: boolean;
}

function readViewport(): ViewportState {
  const width = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const height = typeof window !== 'undefined' ? window.innerHeight : 900;
  return {
    width,
    height,
    isMobile: width < 768,
    isSmallMobile: width < 430,
    isTablet: width >= 768 && width < 1080,
    isPortrait: height > width,
  };
}

export function useViewport(): ViewportState {
  const [vp, setVp] = useState<ViewportState>(readViewport);

  useEffect(() => {
    const update = () => setVp(readViewport());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return vp;
}
