// One MapLibre map for the whole video. The camera is a fixed plate per scene (changes only at cuts),
// so frames within a scene never move the WebGL camera — no tile shimmer. Motion comes from a CSS
// push-in applied by the parent to the map AND its DOM overlays together, so labels stay aligned.
import React, { useEffect, useRef, useState } from 'react';
import { staticFile, useDelayRender } from 'remotion';
import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, Map as MlMap, StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as turf from '@turf/turf';
import geo from './geo.json';
import { W, H, type Cam } from './proj';

const route = turf.lineString(geo.route as [number, number][]);
const routeKm = turf.length(route);
const partial = (p: number) => (p <= 0 ? turf.featureCollection([]) : turf.lineSliceAlong(route, 0, Math.max(0.001, routeKm * Math.min(1, p))));

// Tiles and the worker are served locally from public/ (see scripts/prepare.mjs).
const abs = (p: string) => new URL(staticFile(p), window.location.href).href;
const makeStyle = (): StyleSpecification => ({
  version: 8,
  sources: {
    sat: {
      type: 'raster', tileSize: 256, maxzoom: 18,
      tiles: [abs('tiles') + '/{z}/{y}/{x}.jpg'],
    },
  },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#0b0d10' } },
    { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': -0.3, 'raster-contrast': 0.08, 'raster-brightness-max': 0.82, 'raster-fade-duration': 0 } },
  ],
});

export const MapPlate: React.FC<{ cam: Cam; routeP: number }> = ({ cam, routeP }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { delayRender, continueRender } = useDelayRender();
  const [map, setMap] = useState<MlMap | null>(null);
  const [loading] = useState(() => delayRender('Loading MapLibre', { timeoutInMilliseconds: 120000 }));
  const applied = useRef('');

  useEffect(() => {
    if (!ref.current) return;
    maplibregl.setWorkerUrl(URL.createObjectURL(new Blob(
      [`import "${abs('maplibre-gl-worker.mjs')}";`], { type: 'text/javascript' })));
    const m = new maplibregl.Map({
      container: ref.current, style: makeStyle(), center: cam.center, zoom: cam.zoom,
      interactive: false, attributionControl: false, fadeDuration: 0,
      canvasContextAttributes: { preserveDrawingBuffer: true },
    });
    m.on('load', () => {
      m.addSource('trace', { type: 'geojson', data: partial(routeP) });
      m.addLayer({ id: 'trace-case', type: 'line', source: 'trace', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#16150f', 'line-width': 14, 'line-opacity': 0.75 } });
      m.addLayer({ id: 'trace-line', type: 'line', source: 'trace', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#e3b448', 'line-width': 7 } });
      m.jumpTo(cam);
      applied.current = JSON.stringify([cam, routeP]);
      m.once('idle', () => { setMap(m); continueRender(loading); });
    });
    // no m.remove() cleanup: it interferes with Remotion's render lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!map) return;
    const key = JSON.stringify([cam, routeP]);
    if (key === applied.current) return; // nothing on the map changed this frame
    applied.current = key;
    const h = delayRender('MapLibre frame', { timeoutInMilliseconds: 120000 });
    (map.getSource('trace') as GeoJSONSource | undefined)?.setData(partial(routeP));
    map.jumpTo(cam);
    map.once('idle', () => continueRender(h));
    map.triggerRepaint();
  }, [map, cam, routeP, delayRender, continueRender]);

  return <div ref={ref} style={{ position: 'absolute', width: W, height: H }} />;
};
