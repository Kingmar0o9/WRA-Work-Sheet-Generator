#!/usr/bin/env python3
"""Make the pictures of the build instructions that /build-instructions/ shows.

The guide itself is one PDF: build-instructions/build-a-plant-cell-instructions.pdf
(28 small pages: a cover, how to use it, 12 steps with a Build page and a Learn page each,
teamwork, and putting the kit away). The web page shows every page of it as a picture, so it
reads the same on an old iPad or Chromebook as on paper. Run this from the repo root after
replacing the PDF:

    python3 src/instructions/make_pages.py

Needs Pillow (pip install pillow) and pdftoppm (part of poppler).

What it writes, for each page, into assets/img/instructions/:
  NAME-1600.webp, NAME-800.webp   what most browsers load (the small one on small screens)
  NAME.jpg (1000 wide)            for old browsers that cannot read WebP

After changing the pictures, bump their ?v= in build-instructions/index.html, because the
copies are saved on visitors' devices under that address. If the words on a page changed,
change that picture's description (its alt text) in build-instructions/index.html too.
"""
import os, subprocess, sys, tempfile
from PIL import Image

PDF = 'build-instructions/build-a-plant-cell-instructions.pdf'
OUT = 'assets/img/instructions'
PARTS = ['wall', 'membrane', 'cytoplasm', 'nucleus', 'nucleolus', 'er', 'golgi',
         'chloroplast', 'mitochondrion', 'vacuole', 'amyloplast', 'peroxisome']
NAMES = ['cover', 'how-to']
for i, part in enumerate(PARTS, 1):
    NAMES += ['step-%02d-%s-build' % (i, part), 'step-%02d-%s-learn' % (i, part)]
NAMES += ['teamwork', 'put-away']

if not os.path.exists(PDF):
    sys.exit('Run this from the repo root: ' + PDF + ' was not found.')
os.makedirs(OUT, exist_ok=True)

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['pdftoppm', '-png', '-scale-to-x', '1600', '-scale-to-y', '960', PDF, os.path.join(tmp, 'p')], check=True)
    pages = sorted(f for f in os.listdir(tmp) if f.endswith('.png'))
    if len(pages) != len(NAMES):
        sys.exit('The PDF has %d pages but this script names %d. Update PARTS and NAMES.' % (len(pages), len(NAMES)))
    for page, name in zip(pages, NAMES):
        im = Image.open(os.path.join(tmp, page)).convert('RGB')
        im.save(os.path.join(OUT, name + '-1600.webp'), 'WEBP', quality=82, method=6)
        im.resize((800, 480), Image.LANCZOS).save(os.path.join(OUT, name + '-800.webp'), 'WEBP', quality=84, method=6)
        im.resize((1000, 600), Image.LANCZOS).save(os.path.join(OUT, name + '.jpg'), 'JPEG', quality=82, optimize=True, progressive=True, subsampling=0)
        print('wrote', name)
