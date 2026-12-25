"""Colour maps for the props: one 256px tile per layer, colour on the left, cut-out mask on the right."""
import json, os, sys, cv2, numpy as np
C = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'marmalade', 'gfx'); R = []
for l in json.load(open(f'{C}/layers.json')):
    p = f"{C}/{l['f']}"; im = cv2.imread(p, cv2.IMREAD_UNCHANGED) if os.path.exists(p) else None
    if im is None: c = [int(255 * min(1, v) ** (1 / 2.2)) for v in (l['col'] or [.5, .5, .5, 1])[:3]][::-1]; im = np.full((256, 256, 3), c, 'u1'); print('flat', l)
    a = np.full(im.shape[:2], 255, 'u1')
    if im.shape[2] == 4:
        a = im[:, :, 3]; im = im[:, :, :3]
        if a.min() < 128: m = im[a > 128].mean(0); f = (a[..., None] / 255.); im = (cv2.blur(im * f, (25, 25)) / np.maximum(cv2.blur(f, (25, 25))[..., None], .02) * (1 - f) + im * f); im = np.where((cv2.blur(f, (25, 25)) < .03)[..., None], m, im)
    im = cv2.resize(im.astype('f4'), (256, 256), interpolation=cv2.INTER_AREA); a = cv2.resize(a, (256, 256), interpolation=cv2.INTER_AREA); R.append(np.hstack([np.clip(im, 0, 255).astype('u1'), np.repeat(a[..., None], 3, 2)])); print(l['f'], 'mask' if a.min() < 128 else '')
cv2.imwrite(f'{OUT}/props_c.webp', np.vstack(R), [cv2.IMWRITE_WEBP_QUALITY, 84]); print(os.path.getsize(f'{OUT}/props_c.webp') // 1024, 'KB')
