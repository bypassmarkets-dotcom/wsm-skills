import React from 'react';
import { Composition } from 'remotion';
import { canvas } from './tokens';
import { AdCut } from './AdCut';
import { CUTS } from './registry';

// Remotion serialises Composition props to JSON, so pass only { cutId } and resolve the CutSpec here.
const AdCutById: React.FC<{ cutId: string }> = ({ cutId }) => {
  const cut = CUTS[cutId];
  if (!cut) throw new Error(`Unknown cutId "${cutId}" — add it to src/registry.tsx`);
  return <AdCut cut={cut} />;
};

export const RemotionRoot: React.FC = () => (
  <>
    {Object.entries(CUTS).map(([id, c]) => (
      <Composition key={id} id={id} component={AdCutById} defaultProps={{ cutId: id }}
        width={canvas.width} height={canvas.height} fps={canvas.fps} durationInFrames={Math.round(c.dur * canvas.fps)} />
    ))}
  </>
);
