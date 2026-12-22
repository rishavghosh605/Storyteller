#!/usr/bin/env python3
"""(The /new route.) Cuts Grandma's layers for docs/new/art/ from 1024x1536 transparent PNGs.

  python3 tools/grandma-art.py base.png                              # only the base: blink and mouths are painted
  python3 tools/grandma-art.py base.png --blink closed.png --talk open.png [--wide w.png] [--o o.png] [--tea tea.png] [--cat cat.png]

Without --wide or --o, those mouths are reshaped from the --talk picture. Each extra picture is aligned to the base on the face, and only the eyes or mouth are taken from it.
Needs: pillow, numpy, opencv-python-headless.
"""
import argparse, pathlib
import cv2, numpy as np
from PIL import Image

OUT = pathlib.Path(__file__).resolve().parent.parent / 'docs/new/art'
# Boxes in base-image pixels (x, y, w, h). index.html places the patches at the same numbers.
EYES, MOUTH = (424, 236, 176, 74), (448, 328, 100, 68)
TEA = (230, 500, 570, 440)

def load(p):
    a = np.array(Image.open(p).convert('RGBA'))
    if a.shape[:2] != (1536, 1024): raise SystemExit(f'{p}: expected 1024x1536')
    a[a[..., 3] < 8] = 0
    return a

def align(base, other):
    """Match points between the two pictures and undo any shift, turn or scale ChatGPT added."""
    sift = cv2.SIFT_create(6000)
    (k0, d0), (k1, d1) = (sift.detectAndCompute(cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2GRAY), a[..., 3]) for a in (base, other))
    good = [p for p, q in cv2.BFMatcher().knnMatch(d0, d1, k=2) if p.distance < .75 * q.distance]
    M, ok = cv2.estimateAffinePartial2D(np.float32([k1[p.trainIdx].pt for p in good]), np.float32([k0[p.queryIdx].pt for p in good]), ransacReprojThreshold=2)
    c = M @ [500, 300, 1]
    print(f'  aligned on {int(ok.sum())} points: scale {np.hypot(*M[:, 0]):.4f}, face shift {c[0]-500:.1f}, {c[1]-300:.1f} px')
    return cv2.warpAffine(other, M, (1024, 1536), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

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

def reshape(img, sx, sy, rx=46, centre=(498, 364)):
    """Stretch or narrow a real open mouth, fading to no change on the cheeks, nose and chin."""
    cx, cy = centre
    ys, xs = np.mgrid[0:1536, 0:1024].astype(np.float32)
    g = np.exp(-(((xs-cx)/rx)**6 + ((ys-cy)/24)**4))
    mx = cx + (xs-cx) / (1 + (sx-1)*g)
    my = cy + (ys-cy) / (1 + (sy-1)*g)
    return cv2.remap(img, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_CUBIC)

def match_colour(base, other, spots):
    """Shift the edit's colour to the base's, judged on the skin just around the patch, so no edge shows."""
    ring = (ellipses(base.shape[:2], spots, 14) > 127) & ~(ellipses(base.shape[:2], spots, 6) > 127)
    d = np.median(base[ring][:, :3].astype(float) - other[ring][:, :3].astype(float), axis=0)
    out = other.copy(); out[..., :3] = np.clip(other[..., :3] + d, 0, 255).astype(np.uint8)
    return out

def tea_patch(base, tea):
    """Only the hands, cup and the shawl around them, feathered into the base picture."""
    x, y, w, h = TEA
    soft = np.zeros((h, w), np.uint8); soft[24:-24, 24:-24] = 255
    out = tea[y:y+h, x:x+w].copy()
    out[..., 3] = np.minimum(base[y:y+h, x:x+w, 3], cv2.GaussianBlur(soft, (0, 0), 9))
    Image.fromarray(out).save(OUT / 'tea.webp', quality=90, method=6)

def cat_cutout(path):
    """Key out the green, trim, and keep it small."""
    a = np.array(Image.open(path).convert('RGB')).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    other = np.maximum(r, b)
    alpha = np.clip(1 - (g - other - 20) / 90, 0, 1)
    alpha = cv2.erode(alpha, np.ones((3, 3)))
    a[..., 1] = np.minimum(g, other * 1.02)   # no green fringe
    im = Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8))
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox())
    im = im.resize((460, round(460 * im.height / im.width)), Image.LANCZOS)
    print('  cat', im.size)
    im.save(OUT / 'cat.webp', quality=90, method=6)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('base'); [ap.add_argument(f) for f in ('--blink', '--talk', '--wide', '--o', '--tea', '--cat')]
    args = ap.parse_args(); OUT.mkdir(parents=True, exist_ok=True)
    base = load(args.base)
    Image.fromarray(base).save(OUT / 'base.webp', quality=88, method=6)
    edit = lambda p, fallback: align(base, load(p)) if p else fallback()
    patch(edit(args.blink, lambda: closed_eyes(base)), EYES, 'eyes-closed', EYE_SPOTS)
    patch(base, MOUTH, 'mouth-closed', MOUTH_SPOTS)
    talk = align(base, load(args.talk)) if args.talk else None
    for name, pic, rx, ry, sx, sy in (('mouth-open1', None, 23, 8, 1, 1), ('mouth-open2', args.wide, 24, 15, 1.04, 1.6), ('mouth-o', args.o, 13, 13, .82, 1.3)):
        made = lambda: open_mouth(base, rx, ry) if talk is None else reshape(talk, sx, sy, 46 if sx >= 1 else 52)
        patch(match_colour(base, align(base, load(pic)), MOUTH_SPOTS) if pic else made(), MOUTH, name, MOUTH_SPOTS)
    if args.tea: tea_patch(base, align(base, load(args.tea)))
    if args.cat: cat_cutout(args.cat)
    for f in sorted(OUT.glob('*.webp')): print(f'{f.name:22} {f.stat().st_size//1024} KB')

main()
