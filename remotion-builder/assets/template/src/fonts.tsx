// Loads the three brand families before any frame is captured (Google Fonts CSS + delayRender).
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';

const HREF = 'https://fonts.googleapis.com/css2?family=Noto+Serif+Thai:wght@500;700;800&family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=block';
const PROBES = ['800 40px "Noto Serif Thai"', '500 40px "IBM Plex Sans Thai"', '600 40px "IBM Plex Sans Thai"', '700 40px "IBM Plex Sans Thai"', '400 40px "IBM Plex Mono"'];

export const BrandFonts: React.FC = () => {
  const [h] = useState(() => delayRender('brand-fonts', { timeoutInMilliseconds: 60000 }));
  useEffect(() => {
    let link = document.querySelector<HTMLLinkElement>('link[data-wsm-fonts]');
    if (!link) { link = document.createElement('link'); link.rel = 'stylesheet'; link.href = HREF; link.dataset.wsmFonts = '1'; document.head.appendChild(link); }
    const done = () => Promise.all(PROBES.map((p) => document.fonts.load(p, 'กขค Aa 0123'))).then(() => document.fonts.ready).finally(() => continueRender(h));
    if (link.sheet) done(); else { link.addEventListener('load', done); link.addEventListener('error', () => continueRender(h)); }
  }, []);
  return null;
};
