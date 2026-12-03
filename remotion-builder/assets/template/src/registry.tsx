// Cut registry. Remotion serialises Composition props to JSON (functions/JSX are dropped),
// so compositions receive only { cutId } and look the full CutSpec up here.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { color } from './tokens';
import type { CutSpec } from './AdCut';
import { parcel11 } from './cuts/parcel11';

// Overlay-only test: same cut, flat backdrop (no WebGL / no token) — used by tests/run_tests.sh --full.
const overlaysTest: CutSpec = { ...parcel11, id: 'overlays', no: 0,
  backdrop: <AbsoluteFill style={{ background: `radial-gradient(80% 60% at 50% 40%, #2a3324 0%, ${color.film1} 100%)` }} /> };

export const CUTS: Record<string, CutSpec> = {
  'WSM-11-parcel': parcel11,
  'WSM-Test-overlays': overlaysTest,
};
