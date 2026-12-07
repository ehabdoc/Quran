import { TOTAL_PAGES } from '../data/quranMetadata';
import type { ThemeMode } from '../types/quran';

export interface QcfFontConfig {
  fontFamily: string;
  darkPaletteName?: string;
  usesOtSvg: boolean;
}

const loadedFontKeys = new Set<string>();
const loadingPromises = new Map<string, Promise<QcfFontConfig>>();

function shouldUseOtSvgFallback(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const isFirefox = /Firefox/i.test(navigator.userAgent);
  const supportsFontPalette =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('font-palette', 'normal');
  return isFirefox || !supportsFontPalette;
}

function getFontConfig(page: number, theme: ThemeMode): QcfFontConfig {
  const usesOtSvg = shouldUseOtSvgFallback();
  if (usesOtSvg) {
    return {
      fontFamily: `QCF4_SVG_${theme}_p${page}`,
      usesOtSvg: true,
    };
  }
  return {
    fontFamily: `QCF4_p${page}`,
    darkPaletteName: `--qcf4-dark-p${page}`,
    usesOtSvg: false,
  };
}

function getFontUrl(page: number, theme: ThemeMode, usesOtSvg: boolean): string {
  if (usesOtSvg) {
    const mode = theme === 'dark' ? 'dark' : 'light';
    return `https://verses.quran.foundation/fonts/quran/hafs/v4/ot-svg/${mode}/woff2/p${page}.woff2`;
  }
  return `https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p${page}.woff2`;
}

export async function ensureQcfPageFont(
  page: number,
  theme: ThemeMode
): Promise<QcfFontConfig> {
  const clamped = Math.max(1, Math.min(TOTAL_PAGES, page));
  const config = getFontConfig(clamped, theme);
  const cacheKey = config.fontFamily;

  if (loadedFontKeys.has(cacheKey)) {
    return config;
  }

  const existing = loadingPromises.get(cacheKey);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    const styleId = `style-${cacheKey}`;
    if (!document.getElementById(styleId)) {
      const url = getFontUrl(clamped, theme, config.usesOtSvg);
      const styleEl = document.createElement('style');
      styleEl.id = styleId;

      let css = `
@font-face {
  font-family: "${config.fontFamily}";
  src: url("${url}") format("woff2");
  font-display: block;
}
.qcf-page-${clamped} {
  font-family: "${config.fontFamily}", "Amiri", serif;
}
`;
      if (!config.usesOtSvg && config.darkPaletteName) {
        css += `
@font-palette-values ${config.darkPaletteName} {
  font-family: "${config.fontFamily}";
  base-palette: 1;
}
.dark .qcf-page-${clamped} {
  font-palette: ${config.darkPaletteName};
}
`;
      }
      styleEl.textContent = css;
      document.head.appendChild(styleEl);
    }

    if (document.fonts && typeof document.fonts.load === 'function') {
      await document.fonts.load(`1em "${config.fontFamily}"`);
    }

    loadedFontKeys.add(cacheKey);
    return config;
  })().finally(() => {
    loadingPromises.delete(cacheKey);
  });

  loadingPromises.set(cacheKey, promise);
  return promise;
}

export function prefetchQcfFonts(page: number, theme: ThemeMode) {
  const targets = [page - 1, page + 1].filter((p) => p >= 1 && p <= TOTAL_PAGES);
  for (const p of targets) {
    ensureQcfPageFont(p, theme).catch(() => {
      // Ignore prefetch errors
    });
  }
}
