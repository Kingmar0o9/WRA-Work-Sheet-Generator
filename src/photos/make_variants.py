#!/usr/bin/env python3
"""Make the smaller, modern-format copies of the site's pictures.

Every picture on the site is served in the newest format the browser can read:
AVIF first, then WebP, then the original file. This script writes those copies
next to each original. Run it from the repo root after adding or changing a picture:

    python3 src/photos/make_variants.py            # only what is missing or older than its source
    python3 src/photos/make_variants.py --force    # everything

Needs Pillow 11.3 or newer (it has AVIF built in): pip install "pillow>=11.3"

What it writes
  assets/img/photos/NAME.jpg (1600 wide)  ->  NAME.avif, NAME.webp, NAME-1000.avif, NAME-1000.webp
  assets/img/cell-*.webp, assets/img/parts/*.webp, assets/img/tools/*.webp,
  assets/img/tray-empty.webp               ->  same name .avif
  (A smaller 1200-wide copy of the cell pictures was tried and saved almost nothing, so there is none.)

After changing a picture, also bump its ?v= in the pages (and VER in assets/js/gallery.js),
because the copies are saved on visitors' devices under that address.
"""
import glob, os, sys
from PIL import Image, features

FORCE = '--force' in sys.argv
AVIF_Q, WEBP_Q = 60, 78   # photos
RENDER_AVIF_Q = 60        # pictures rendered from the 3D model, and screenshots

if not features.check('avif'):
    sys.exit('This Pillow cannot write AVIF. Install Pillow 11.3 or newer.')

made = []

def stale(src, out):
    return FORCE or not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(src)

def write(src, out, width=None, **opts):
    if not stale(src, out):
        return
    im = Image.open(src)
    im.load()
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    if out.endswith('.avif'):
        im.save(out, quality=opts['q'], speed=2)
    else:
        im.save(out, quality=opts['q'], method=6)
    made.append((out, os.path.getsize(out), os.path.getsize(src)))

# Photos of the printed kit: skip the ready-made sizes (-1000, -thumb, -square).
for src in sorted(glob.glob('assets/img/photos/*.jpg')):
    base = src[:-4]
    if base.endswith(('-1000', '-thumb', '-square')):
        continue
    write(src, base + '.avif', q=AVIF_Q)
    write(src, base + '.webp', q=WEBP_Q)
    write(src, base + '-1000.avif', width=1000, q=AVIF_Q)
    write(src, base + '-1000.webp', width=1000, q=WEBP_Q)

# Pictures rendered from the 3D model, tool screenshots, the empty tray: same size, AVIF copy.
for src in sorted(glob.glob('assets/img/cell-*.webp') + glob.glob('assets/img/parts/*.webp') + glob.glob('assets/img/tools/*.webp')) + ['assets/img/tray-empty.webp']:
    write(src, src[:-5] + '.avif', q=RENDER_AVIF_Q)

for out, size, orig in made:
    print('%-58s %7d bytes  (source %d)' % (out, size, orig))
print('%d files written' % len(made))
