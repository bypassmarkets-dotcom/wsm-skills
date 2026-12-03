// AdCut — the reusable 9:16 shell. Give it a cut spec and it composes:
// Map → Grade → overlays(ui) → Letterbox → Brand → Subtitles → Progress (+ optional VO/music).
import React from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import { color } from './tokens';
import { useT } from './kit';
import type { Cam } from './kit';
import { MapLayer, GeoFrame } from './MapLayer';
import { BrandFonts } from './fonts';
import { Brand, Grade, Letterbox, Progress, Sub, Subtitles } from './overlays';

export type CutSpec = {
  id: string; no: number; dur: number; brand: string; tagline: string;
  cam: (t: number) => Cam;
  geo?: (t: number) => GeoFrame;
  bar: (t: number) => number;              // 0..1 letterbox
  ui: React.FC<{ bar: number }>;           // overlays; read time with useT()
  subs: Sub[];
  beats: [number, number, string, string, string, string][];
  audio?: { vo?: string; music?: string; musicVol?: number };
  backdrop?: React.ReactNode;              // replaces MapLayer (e.g. <Img>, <OffthreadVideo>) for non-map ads
};

export const AdCut: React.FC<{ cut: CutSpec }> = ({ cut }) => {
  const t = useT(); const bar = cut.bar(t); const UI = cut.ui;
  return (
    <AbsoluteFill style={{ background: color.film1, overflow: 'hidden' }}>
      <BrandFonts />
      {cut.backdrop ?? <MapLayer cam={cut.cam} geo={cut.geo} />}
      <Grade />
      <AbsoluteFill><UI bar={bar} /></AbsoluteFill>
      <Letterbox bar={bar} />
      <Brand name={cut.brand} tagline={cut.tagline} bar={bar} />
      <Subtitles subs={cut.subs} />
      <Progress dur={cut.dur} />
      {cut.audio?.vo && <Audio src={staticFile(cut.audio.vo)} />}
      {cut.audio?.music && <Audio src={staticFile(cut.audio.music)} volume={cut.audio.musicVol ?? 0.12} />}
    </AbsoluteFill>
  );
};
