import type * as React from 'react';

/** Provenance of an on-screen value. Every value declares one. */
export type Status = 'ok' | 'calc' | 'demo' | 'wait' | 'sim';

/** Shared timing props. Omit `t` for a static, fully shown frame; pass the current time in seconds to animate exactly like the source engine. */
export interface Timed { t?: number; start?: number; end?: number; className?: string; style?: React.CSSProperties }

export interface HookProps extends Timed { kicker?: string; /** 1–2 lines, ≈9 Thai glyphs each; "**x**" = gold-2 */ title: string[]; sub?: string }
export declare function Hook(props: HookProps): React.ReactElement | null;

export interface TambonCardProps extends Timed { code?: string; name: string; nameEn?: string; meta?: { value?: string | number | null; unit: string }[]; total?: number; index?: number }
export declare function TambonCard(props: TambonCardProps): React.ReactElement | null;

export interface HudMeterProps extends Timed { label: string; value?: string | number | null; unit?: string; /** 0–1 */ progress?: number; left?: string; mid?: string; right?: string; source?: string }
export declare function HudMeter(props: HudMeterProps): React.ReactElement | null;

export interface DataRow { label: string; value?: string | number | null; status?: Status; badge?: string; active?: boolean; ok?: boolean; /** row reveal time (s) when animated */ at?: number }
export interface DataPanelProps extends Timed { label: string; rows: DataRow[]; source?: string }
export declare function DataPanel(props: DataPanelProps): React.ReactElement | null;

export interface ProvenanceBadgeProps { status?: Status; label?: string; className?: string; style?: React.CSSProperties }
export declare function ProvenanceBadge(props: ProvenanceBadgeProps): React.ReactElement;

export interface ChecklistProps { label?: string; rows: { ok?: boolean; question: string; answer?: string }[]; className?: string; style?: React.CSSProperties }
export declare function Checklist(props: ChecklistProps): React.ReactElement;

export interface StepperProps { steps: string[]; current?: number; className?: string; style?: React.CSSProperties }
export declare function Stepper(props: StepperProps): React.ReactElement;

export interface ChipProps extends Timed { ok?: boolean; children: string }
export declare function Chip(props: ChipProps): React.ReactElement | null;
export declare function Chips(props: { children?: React.ReactNode; className?: string; style?: React.CSSProperties }): React.ReactElement;

export interface SubtitleProps extends Timed { /** "\n" breaks a line; at most 2 lines */ children: string }
export declare function Subtitle(props: SubtitleProps): React.ReactElement | null;

export interface PinProps { label?: string; sub?: string; stem?: number; className?: string; style?: React.CSSProperties }
export declare function Pin(props: PinProps): React.ReactElement;
export declare function MapLabel(props: { children?: React.ReactNode; className?: string; style?: React.CSSProperties }): React.ReactElement;

export interface TagProps { children: string; className?: string; style?: React.CSSProperties }
export declare function Tag(props: TagProps): React.ReactElement;
export declare function LengthTag(props: { children?: React.ReactNode; className?: string; style?: React.CSSProperties }): React.ReactElement;

export interface CtaCardProps extends Timed { kicker?: string; title: string[]; pills?: string[]; foot?: string; /** default "ทักมาคุยได้เลย"; "→" is appended */ button?: string }
export declare function CtaCard(props: CtaCardProps): React.ReactElement | null;

export interface LetterboxProps { /** 0 closed – 1 open (96px) */ bar?: number; brand?: string; tagline?: string; note?: string; /** 0–1 */ progress?: number; background?: React.ReactNode; children?: React.ReactNode; className?: string; style?: React.CSSProperties }
export declare function Letterbox(props: LetterboxProps): React.ReactElement;

export declare function Md(props: { children?: string; emClass?: string }): React.ReactElement;

export interface Kit {
  clamp(v: number, a: number, b: number): number; lerp(a: number, b: number, t: number): number;
  pr(t: number, a: number, b: number): number; eio(x: number): number; eout(x: number): number; esine(x: number): number;
  fio(t: number, a: number, b: number, fi?: number, fo?: number): number; wipe(p: number): React.CSSProperties;
  parseMd(s: string): { text: string; em: boolean }[]; raiNganWa(m2: number): string; barAt(t: number, dur: number): number;
}

declare global {
  interface Window {
    WSM: {
      Hook: typeof Hook; TambonCard: typeof TambonCard; HudMeter: typeof HudMeter; DataPanel: typeof DataPanel;
      ProvenanceBadge: typeof ProvenanceBadge; Checklist: typeof Checklist; Stepper: typeof Stepper; Chip: typeof Chip; Chips: typeof Chips;
      Subtitle: typeof Subtitle; Pin: typeof Pin; MapLabel: typeof MapLabel; Tag: typeof Tag; LengthTag: typeof LengthTag;
      CtaCard: typeof CtaCard; Letterbox: typeof Letterbox; Md: typeof Md; kit: Kit; STATUS: Record<Status, string>;
    };
  }
}
