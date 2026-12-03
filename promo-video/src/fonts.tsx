// Brand fonts bundled locally (@fontsource), awaited before any frame is captured.
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import '@fontsource/noto-serif-thai/thai-500.css';
import '@fontsource/noto-serif-thai/thai-700.css';
import '@fontsource/noto-serif-thai/thai-800.css';
import '@fontsource/noto-serif-thai/latin-700.css';
import '@fontsource/noto-serif-thai/latin-800.css';
import '@fontsource/ibm-plex-sans-thai/thai-400.css';
import '@fontsource/ibm-plex-sans-thai/thai-500.css';
import '@fontsource/ibm-plex-sans-thai/thai-600.css';
import '@fontsource/ibm-plex-sans-thai/thai-700.css';
import '@fontsource/ibm-plex-sans-thai/latin-400.css';
import '@fontsource/ibm-plex-sans-thai/latin-500.css';
import '@fontsource/ibm-plex-sans-thai/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';

const PROBES = ['800 40px "Noto Serif Thai"', '700 40px "Noto Serif Thai"', '500 40px "IBM Plex Sans Thai"', '600 40px "IBM Plex Sans Thai"', '500 40px "IBM Plex Mono"'];

export const BrandFonts: React.FC = () => {
  const [h] = useState(() => delayRender('brand-fonts', { timeoutInMilliseconds: 60000 }));
  useEffect(() => {
    Promise.all(PROBES.map((p) => document.fonts.load(p, 'กขค Aa 0123'))).then(() => document.fonts.ready).finally(() => continueRender(h));
  }, [h]);
  return null;
};
