"""Packs Poly Haven (CC0) photos for Shadowcraft. Usage: shadow_textures.py <folder of 1k downloads> <out folder>
Needs <name>_c.jpg, _n.jpg, _r.jpg for clay_plaster, wood_table_worn, american_walnut_veneer, metal_plate_02 and artist_workshop.hdr"""
import sys, os, cv2, numpy as np
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
rd = lambda n, s=1024: cv2.resize(cv2.imread(f'{src}/{n}.jpg'), (s, s), interpolation=cv2.INTER_AREA)
wr = lambda n, a, q: cv2.imwrite(f'{out}/{n}.webp', a, [cv2.IMWRITE_WEBP_QUALITY, q])
for a, b in (('clay_plaster', 'wall'), ('wood_table_worn', 'table')):
    wr(b + '_c', rd(a + '_c'), 82); wr(b + '_n', rd(a + '_n'), 84)
def lum(n, blur=60):  # even out large blotches so any tint can go on top
    g = cv2.cvtColor(rd(n, 512), cv2.COLOR_BGR2GRAY).astype(np.float32); g = g / (cv2.GaussianBlur(g, (0, 0), blur, borderType=cv2.BORDER_REFLECT) + 1); g = (g - g.mean()) / (g.std() * 3.2); return np.clip(g * .5 + .5, 0, 1) * 255
wood, scratch, rough = lum('american_walnut_veneer_c'), lum('metal_plate_02_c'), lum('metal_plate_02_r')
wr('grain', np.dstack([rough, scratch, wood]).astype(np.uint8), 88)  # red wood, green scratches, blue roughness
h = cv2.imread(f'{src}/artist_workshop.hdr', -1); cv2.imwrite(f'{out}/room.hdr', cv2.resize(h, (256, 128), interpolation=cv2.INTER_AREA))
