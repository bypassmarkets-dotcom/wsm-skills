// Deterministic Mapbox layer for Remotion. Per frame: jumpTo(cam) → wait for 'idle' → continueRender.
// Same style as the HTML engine (Esri imagery + AWS terrarium DEM, ×1.4 terrain).
import React, { useEffect, useRef, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from 'remotion';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { canvas } from './tokens';
import type { Cam } from './kit';

mapboxgl.accessToken = process.env.REMOTION_MAPBOX_TOKEN || '';

export type GeoFrame = { lines?: GeoJSON.Feature[]; fill?: GeoJSON.Feature[]; exaggeration?: number; gray?: number };

const STYLE: mapboxgl.Style = {
  version: 8,
  sources: {
    sat: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18 },
    dem: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13 },
    lines: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    fill: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#0b0d10' } },
    { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': -0.08, 'raster-contrast': 0.08, 'raster-brightness-max': 0.92, 'raster-fade-duration': 0 } },
    { id: 'fill', type: 'fill', source: 'fill', paint: { 'fill-color': '#e3b448', 'fill-opacity': 0.18 } },
    { id: 'glow', type: 'line', source: 'lines', paint: { 'line-color': '#e3b448', 'line-width': 14, 'line-opacity': 0.25, 'line-blur': 8 } },
    { id: 'lines', type: 'line', source: 'lines', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#e3b448', 'line-width': 5 } },
  ],
} as any;

export const MapLayer: React.FC<{ cam: (t: number) => Cam; geo?: (t: number) => GeoFrame; fps?: number }> = ({ cam, geo, fps = canvas.fps }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<mapboxgl.Map | null>(null);
  const [boot] = useState(() => delayRender('mapbox-load'));
  const frame = useCurrentFrame(); const t = frame / fps;

  useEffect(() => {
    const m = new mapboxgl.Map({ container: ref.current!, style: STYLE, ...cam(0), interactive: false, fadeDuration: 0, attributionControl: false, preserveDrawingBuffer: true, antialias: true });
    m.on('load', () => { m.setTerrain({ source: 'dem', exaggeration: 1.4 }); setMap(m); continueRender(boot); });
    return () => m.remove();
  }, []);

  useEffect(() => {
    if (!map) return;
    const h = delayRender(`map-frame-${frame}`);
    const g = geo ? geo(t) : {};
    (map.getSource('lines') as mapboxgl.GeoJSONSource).setData({ type: 'FeatureCollection', features: g.lines || [] });
    (map.getSource('fill') as mapboxgl.GeoJSONSource).setData({ type: 'FeatureCollection', features: g.fill || [] });
    if (g.exaggeration) map.setTerrain({ source: 'dem', exaggeration: g.exaggeration });
    if (g.gray != null) map.setPaintProperty('sat', 'raster-saturation', -0.08 - 0.92 * g.gray);
    map.jumpTo(cam(t));
    map.once('idle', () => continueRender(h));
  }, [map, frame]);

  return <AbsoluteFill><div ref={ref} style={{ width: canvas.width, height: canvas.height }} /></AbsoluteFill>;
};
