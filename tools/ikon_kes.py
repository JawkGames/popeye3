#!/usr/bin/env python3
"""Başsız Chrome ekran görüntüsünü tam BOY x BOY kareye kırpar (ikon.yml çağırır)."""
import sys
from PIL import Image
yol, boy = sys.argv[1], int(sys.argv[2])
im = Image.open(yol).convert('RGBA')
im = im.crop((0, 0, min(boy, im.width), min(boy, im.height)))
if im.size != (boy, boy):
    yeni = Image.new('RGBA', (boy, boy), (0, 0, 0, 0)); yeni.paste(im, (0, 0)); im = yeni
im.save(yol, optimize=True)
