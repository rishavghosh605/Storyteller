#!/usr/bin/env python3
"""(The /new route.) Cuts Grandma's layers for docs/new/art/ from 1024x1536 transparent PNGs.

  python3 tools/grandma-art.py base.png                              # blink and mouths painted from the base
  python3 tools/grandma-art.py base.png --blink closed.png --talk open.png [--wide w.png] [--o o.png]

Each extra picture is aligned to the base on the face, and only the eyes or mouth are taken from it.
Needs: pillow, numpy, opencv-python-headless.
"""
import argparse, pathlib
import cv2, numpy as np
from PIL import Image

OUT = pathlib.Path(__file__).resolve().parent.parent / 'docs/new/art'
# Boxes in base-image pixels (x, y, w, h). index.html places the patches at the same numbers.
EYES, MOUTH = (424, 236, 176, 74), (448, 328, 100, 68)
FACE = (370, 150, 280, 270)

def load(p):
    a = np.array(Image.open(p).convert('RGBA'))
    if a.shape[:2] != (1536, 1024): raise SystemExit(f'{p}: expected 1024x1536')
    a[a[..., 3] < 8] = 0
    return a

def align(base, other):
    x, y, w, h = FACE
    g = lambda a: cv2.cvtColor(a[y-60:y+h+60, x-60:x+w+60, :3], cv2.COLOR_RGB2GRAY)
    warp = np.eye(2, 3, dtype=np.float32)
    cc, warp = cv2.findTransformECC(g(base), g(other), warp, cv2.MOTION_AFFINE,
                                    (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), None, 5)
    T = np.array([[1, 0, x-60], [0, 1, y-60], [0, 0, 1]], np.float32)
    M = (T @ np.vstack([warp, [0, 0, 1]]) @ np.linalg.inv(T))[:2]
    print(f'  aligned: match {cc:.3f}, shift {warp[0,2]:.1f}, {warp[1,2]:.1f} px')
    return cv2.warpAffine(other, M, (1024, 1536), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)

def ellipses(shape, spots, grow=0):
    m = np.zeros(shape, np.uint8)
    for cx, cy, rx, ry, a in spots:
        cv2.ellipse(m, (cx, cy), (rx+grow, ry+grow), a, 0, 360, 255, -1, cv2.LINE_AA)
    return m

def patch(img, box, name, spots):
    """Feathered cut-out: opaque over the spots, fading to nothing around them."""
    x, y, w, h = box
    soft = cv2.GaussianBlur(ellipses(img.shape[:2], spots, 5), (0, 0), 3)
    out = img[y:y+h, x:x+w].copy()
    out[..., 3] = np.minimum(out[..., 3], soft[y:y+h, x:x+w])
    Image.fromarray(out).save(OUT / f'{name}.webp', quality=92, method=6)

EYE_SPOTS = [(461, 265, 30, 20, 9), (562, 280, 30, 20, 9)]
MOUTH_SPOTS = [(498, 361, 44, 19, 5)]

def inpaint(base, spots):
    rgb = cv2.inpaint(base[..., :3], ellipses(base.shape[:2], spots), 7, cv2.INPAINT_TELEA)
    return np.dstack([rgb, base[..., 3]])

def paint(img, box, draw):
    """Draw at 4x inside box and shrink, for smooth edges. draw(layer, P) paints RGBA; P maps image points."""
    x, y, w, h = box
    layer = np.zeros((h*4, w*4, 4), np.uint8)
    draw(layer, lambda px, py: (int((px-x)*4), int((py-y)*4)))
    s = cv2.resize(cv2.GaussianBlur(layer, (0, 0), 2), (w, h), interpolation=cv2.INTER_AREA).astype(float)
    out = img.copy(); a = s[..., 3:] / 255
    out[y:y+h, x:x+w, :3] = (out[y:y+h, x:x+w, :3] * (1-a) + s[..., :3] * a).astype(np.uint8)
    return out

def closed_eyes(base):
    def draw(l, P):
        for cx, cy in ((462, 268), (561, 283)):
            cv2.ellipse(l, P(cx, cy-8), (88, 40), 9, 0, 360, (236, 160, 122, 70), -1, cv2.LINE_AA)   # the lid catches the lamp
            cv2.ellipse(l, P(cx, cy-4), (92, 40), 9, 18, 162, (112, 62, 46, 255), 10, cv2.LINE_AA)
            cv2.ellipse(l, P(cx, cy-20), (94, 40), 9, 205, 335, (190, 112, 84, 130), 7, cv2.LINE_AA)  # the fold
    return paint(inpaint(base, EYE_SPOTS), EYES, draw)

def open_mouth(base, rx, ry):
    def draw(l, P):
        c = P(498, 361)
        cv2.ellipse(l, c, (rx*4+9, ry*4+9), 5, 0, 360, (184, 92, 80, 255), -1, cv2.LINE_AA)   # lips
        inner = np.zeros(l.shape[:2], np.uint8)
        cv2.ellipse(inner, c, (rx*4, ry*4), 5, 0, 360, 255, -1, cv2.LINE_AA)
        fill = np.zeros_like(l); fill[:] = (96, 34, 34, 255)
        if rx > ry * 1.2:   # teeth show when the mouth is wide, not for "o"
            cv2.ellipse(fill, (c[0], c[1]-ry*4), (rx*4, int(ry*2.2)), 5, 0, 360, (240, 226, 208, 255), -1, cv2.LINE_AA)
        cv2.ellipse(fill, (c[0], c[1]+ry*4), (int(rx*2.6), int(ry*2.4)), 5, 0, 360, (190, 90, 92, 255), -1, cv2.LINE_AA)
        l[inner > 127] = fill[inner > 127]
    return paint(inpaint(base, MOUTH_SPOTS), MOUTH, draw)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('base'); [ap.add_argument(f) for f in ('--blink', '--talk', '--wide', '--o')]
    args = ap.parse_args(); OUT.mkdir(parents=True, exist_ok=True)
    base = load(args.base)
    Image.fromarray(base).save(OUT / 'base.webp', quality=88, method=6)
    edit = lambda p, fallback: align(base, load(p)) if p else fallback()
    patch(edit(args.blink, lambda: closed_eyes(base)), EYES, 'eyes-closed', EYE_SPOTS)
    patch(base, MOUTH, 'mouth-closed', MOUTH_SPOTS)
    for name, pic, rx, ry in (('mouth-open1', args.talk, 23, 8), ('mouth-open2', args.wide, 24, 15), ('mouth-o', args.o, 13, 13)):
        patch(edit(pic, lambda: open_mouth(base, rx, ry)), MOUTH, name, MOUTH_SPOTS)
    for f in sorted(OUT.glob('*.webp')): print(f'{f.name:22} {f.stat().st_size//1024} KB')

main()
