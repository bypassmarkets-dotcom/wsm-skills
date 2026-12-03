# Render one ad cut to JPEG frames (resumable).
# usage: python3 render_cut.py <cut_no> <fps> <device_scale> '<extra query>' [--url http://localhost:8800/Wangsammo%20Ad%20Cuts%209x16.html] [--out frames]
#   GPU:  render_cut.py 11 30 1 ''
#   CPU:  render_cut.py 11 10 0.6 '&lite=1&pr=0.6'
import asyncio, time, sys, os, json
from playwright.async_api import async_playwright

args = sys.argv[1:]
def opt(name, default):
    if name in args:
        i = args.index(name); v = args[i + 1]; del args[i:i + 2]; return v
    return default
URL = opt('--url', 'http://localhost:8800/Wangsammo%20Ad%20Cuts%209x16.html')
OUT = opt('--out', 'frames')
CUT, FPS, DSF, Q = int(args[0]), int(args[1]), float(args[2]), (args[3] if len(args) > 3 else '')
D = f'{OUT}/c{CUT}'; os.makedirs(D, exist_ok=True)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1080, 'height': 1920}, device_scale_factor=DSF)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'{URL}?render=1&cut={CUT}{Q}')
        await pg.wait_for_function('window.__wsmReady===true', timeout=180000)
        info = await pg.evaluate('window.__wsmCut()'); N = int(info['dur'] * FPS)
        t0 = time.time(); n = 0
        for f in range(N):
            fn = f'{D}/{f:05d}.jpg'
            if os.path.exists(fn): continue
            await pg.evaluate(f'window.__wsmSeek({f / FPS:.4f})')
            await pg.screenshot(path=fn + '.tmp.jpg', type='jpeg', quality=90, timeout=180000)
            os.replace(fn + '.tmp.jpg', fn); n += 1
            if n % 60 == 0: print(CUT, f, N, round((time.time() - t0) / n, 2), 's/frame', flush=True)
        print('DONE', CUT, N, json.dumps(info), 'errors', errs[:5], flush=True)
        await b.close()

asyncio.run(main())
