import {
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  IBM_Plex_Sans_Arabic,
  IBM_Plex_Sans_Devanagari,
  Noto_Sans_Malayalam,
  Noto_Sans_Tamil,
} from 'next/font/google';

/*
 * One Latin UI face plus script fallbacks (customers write Hindi, Malayalam, Tamil, Arabic).
 * next/font self-hosts the files at build time and splits them by unicode range, so a browser
 * only downloads a script's file when text in that script appears. The fallback order is set in
 * globals.css (--font-sans). Adding a script is one import here and one entry there.
 * next/font reads these options statically, so they must stay literals (no shared constants).
 * The --font-plex-* variables also list a generated "... Fallback" face (local Arial) that
 * matches every character, so it would catch Arabic before IBM Plex Sans Arabic got a turn
 * (adjustFontFallback: false is ignored by Turbopack). globals.css therefore names the real
 * families itself and never uses those variables.
 */
export const plexSans = IBM_Plex_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-sans',
  display: 'swap',
});
export const plexMono = IBM_Plex_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400'],
  variable: '--font-plex-mono',
  display: 'swap',
});
export const plexDevanagari = IBM_Plex_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-devanagari',
  display: 'swap',
  preload: false,
});
export const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-arabic',
  display: 'swap',
  preload: false,
});
export const notoMalayalam = Noto_Sans_Malayalam({
  subsets: ['malayalam'],
  weight: ['400', '500', '600'],
  variable: '--font-noto-malayalam',
  display: 'swap',
  preload: false,
});
export const notoTamil = Noto_Sans_Tamil({
  subsets: ['tamil'],
  weight: ['400', '500', '600'],
  variable: '--font-noto-tamil',
  display: 'swap',
  preload: false,
});

export const fontVariables = [
  plexSans,
  plexMono,
  plexDevanagari,
  plexArabic,
  notoMalayalam,
  notoTamil,
]
  .map((f) => f.variable)
  .join(' ');
