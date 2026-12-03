# Engine API (assets/wsm/ads.js)

## Contents
1. Toolkit `X` (passed to cam/state/ui)
2. Key cameras `K`
3. State keys (`DEF`)
4. Overlay helpers `H`
5. Demo geometry for services 11–15
6. Render protocol

## 1. Toolkit `X`
| Name | Signature | Notes |
|---|---|---|
| `pr(t,a,b)` | 0→1 clamp | progress of t through [a,b] |
| `fio(t,a,b,fi=.4,fo=.4)` | 0→1→0 | fade in/out window |
| `eio, eout, eout2, esine` | x→x | easings |
| `lerp, clamp` | | |
| `fly(a,b,p,dip=0)` | cam | eased mix of two cameras; `dip` pulls zoom out mid-flight |
| `drift(c,p,db=9,dz=.12)` | cam | gentle bearing/zoom breathe |
| `orbit(c,p,db,dz=0,dp=0)` | cam | linear bearing/zoom/pitch offset × p |
| `routeCam(p)` | cam | follows the real route at fraction p |
| `pointAt(p)` | [lng,lat] | point on route |
| `P(ll)` | {x,y} | project lng/lat to stage px (camera already set this frame) |
| `hav(a,b)` | km | great-circle distance |
| `brg(a,b)` | deg | initial bearing |
| `off(c,az,m)` | [lng,lat] | offset c by m metres toward azimuth az |
| `dir8(az)` | Thai | 8-point direction name |
| `sunPos(lat,doy,hour)` | {az,el} | solar azimuth (from N, cw) / elevation, local solar time |
| `D` | data.js | `D.km`, `D.min`, `D.tambon`, `D.district`, `D.bbox` |
| `ORDER, byName` | | tambon order + lookup (`.properties.name/en/area/code/c`) |
| `WSM, UDN, LAT` | | Wang Sam Mo centre, Udon centre, latitude |
| `H, K` | | helpers, cameras |

Camera objects: `{center:[lng,lat], zoom, pitch, bearing}`; zoom is for a 1080-px-wide stage
(engine adds `ZO()` for the real canvas).

## 2. Key cameras `K`
Static: `hook0, hook1, udon, arrive, flat, low, still, parcelHi, parcelTop, parcel, sun, infra,
infraLow, siteHi, site, siteLow`.
Fitted on load: `district, districtHigh, end, t[0..5]` (per tambon), `cmpAll, cmp[0..2]`.
Do not read fitted cameras before load — `cam()` is only called when `ready`.

## 3. State keys (`DEF` defaults)
Original: `route` (0–1 trim), `routeO`, `ex` (terrain exaggeration), `dist` (district line),
`tLine`, `fill`, `active` (tambon idx or −1), `activeK`, `gray` (0–1 desaturate), `bar` (letterbox
0–1), `still`, `nudge`, `pins:{udn,wsm,wsmLabel,wsmSub}`, `tl` (tambon labels), `head`.
Added for 11–15: `hill` (hillshade 0–1), `sunAz`, `roadMaj`, `roadMin`, `poi`,
`parcel` (0–1 trace), `parcelO`, `parcelFill`, `site`, `croad`, `green`, `mass`, `conceptO`
(0 = real view, 1 = concept), `cmp:[a,b,c]` (dashed lines 0–1),
`marks:[{ll,label,sub,p,sm}]` (generic pins), `tags:[{ll,txt,p}]` (small map labels).

## 4. Overlay helpers `H` (all return HTML strings, pure in t)
| Helper | Purpose |
|---|---|
| `hook(t,a,b,{k,title[],sub,top})` | big opening title |
| `cta(t,a,{k,title[],pills[],foot,btn})` | closing card (stays to end) |
| `tag(t,a,b,txt,{top})` | small glass label |
| `chips(t,[[a,txt,ok]],b,{top})` | stacked value chips |
| `note(t,a,b,txt)` | mono honesty line under the brand |
| `panel(t,a,b,{k,rows:[{a,l,v,st,b,dot}],src})` | data panel with provenance badges |
| `table(t,a,b,{k,head[],rows:[{a,on,cells[]}],src})` | comparison table |
| `compass(t,a,b,bearing,{top})` | rotating N/E/S/W rose |
| `sun(t,a,b,{doy,hour,label,paths:[[doy,label]],top})` | sun-path diagram + readouts |
| `ab(t,a,b,on,la,lb)` | A/B toggle (real ↔ concept) |
| `svg(inner)` | full-stage SVG layer for projected lines |
| `routeHud, terrHud, six, tcard, checks, still, explore` | used by cuts 1–5 |

## 5. Demo geometry (services 11–15) — always labelled as sample
`PC` demo parcel centre, `PARCEL.{poly,line,mids}`; `SC` demo site, `CONCEPT.{site,siteLine,
roads,green,mass,entry}`; `CMP` = three tambon centroids used as sample plot positions,
`CMPN` their names. Replace with client coordinates when provided and switch badges to `ok`.

## 6. Render protocol
`?render=1` hides chrome, disables scaling. `?cut=<no>` selects by service number.
`?lite=1` skips the terrain mesh (CPU renderers; ~5× faster, flat ground). `?pr=0.6` lowers
WebGL pixel ratio. `window.__wsmSeek(t)` → Promise resolved when tiles loaded and frame painted.
`window.__wsmCut()` → `{index,id,dur}`. `window.__wsmReady` true after map load.
