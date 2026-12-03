// Pure Web-Mercator projection that matches MapLibre (512-px world tiles, pitch 0, bearing 0).
// Used to place DOM labels / SVG outlines exactly over the map for a given camera.
export type Cam = { center: [number, number]; zoom: number };
export const W = 1080, H = 1920;
const mx = (lon: number) => (lon + 180) / 360;
const my = (lat: number) => { const s = Math.sin((lat * Math.PI) / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };

export const project = (cam: Cam, [lon, lat]: number[]) => {
  const ws = 512 * 2 ** cam.zoom;
  return [(mx(lon) - mx(cam.center[0])) * ws + W / 2, (my(lat) - my(cam.center[1])) * ws + H / 2] as const;
};
