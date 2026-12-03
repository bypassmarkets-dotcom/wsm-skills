import React from 'react';
import { Composition } from 'remotion';
import { Presentation } from './Presentation';
import tl from './timeline.json';

export const Root: React.FC = () => (
  <Composition id="WSM-Presentation" component={Presentation}
    durationInFrames={Math.ceil(tl.dur * 30)} fps={30} width={1080} height={1920} />
);
