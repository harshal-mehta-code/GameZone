"""Packs CC0 photo skies and materials from Poly Haven into small game files.

    pip install numpy opencv-python-headless
    python tools/textures.py <download-cache-dir>

Skies: a tiny float "base" (smooth colour, also used for fog and ambient light) times an 8-bit log detail
image, so gradients never band. Materials: albedo normalised around mid grey, normals packed with roughness.
"""
import concurrent.futures as cf, json, os, sys, urllib.request
import cv2, numpy as np

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'wingbeat', 'gfx')
C = sys.argv[1]; os.makedirs(C, exist_ok=True); os.makedirs(OUT, exist_ok=True)
H = {'User-Agent': 'gamezone-build'}
W, HH, STOPS, OFF = 4096, 1024, 7.0, 2.5
# id: (asset, mean sky brightness, sun colour, night 0..1)
SKIES = {
    'golden': ('qwantani_sunset_puresky', .52, (3.1, 1.75, .86), 0), 'dawn': ('kloppenheim_01_puresky', .5, (1.5, .95, .62), .12),
    'noon': ('kloofendal_48d_partly_cloudy_puresky', .52, (3.3, 3.05, 2.7), 0), 'day': ('sunflowers_puresky', .55, (3.0, 2.75, 2.35), 0),
    'fair': ('table_mountain_1_puresky', .5, (3.2, 2.5, 1.7), 0), 'dusk': ('belfast_sunset_puresky', .3, (.9, .42, .3), .55),
    'blue': ('citrus_orchard_road_puresky', .2, (.34, .2, .2), .75), 'night': ('kloppenheim_02_puresky', .062, (.17, .21, .30), 1),
    'overcast': ('kloofendal_overcast_puresky', .58, (.45, .43, .4), 0), 'storm': ('overcast_soil_puresky', .3, (.12, .12, .13), .35),
    'snow': ('snow_field_puresky', .55, (.4, .38, .36), .08),
}
MATS = ['red_brick_03', 'white_sandstone_bricks_03', 'concrete_wall_008', 'painted_plaster_wall', 'concrete_layers_02', 'gravel_concrete_03',
        'clay_roof_tiles_02', 'grey_roof_01', 'asphalt_02', 'concrete_pavement', 'leafy_grass', 'forrest_ground_01']

def get(url, name):
    p = os.path.join(C, name)
    if not os.path.exists(p):
        d = urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=120).read(); open(p, 'wb').write(d)
    return p
def dirs(h, w):
    el = (1 - (np.arange(h) + .5) / h) * np.pi / 2; az = ((np.arange(w) + .5) / w - .5) * 2 * np.pi
    return el[:, None], az[None, :]
def sky(k):
    asset, level, sun, night = SKIES[k]
    im = cv2.imread(get(f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/{asset}_4k.hdr', asset + '_4k.hdr'), cv2.IMREAD_UNCHANGED)[:, :, ::-1].astype('f4')
    im = im[:im.shape[0] // 2]; im = cv2.resize(im, (W, HH), interpolation=cv2.INTER_AREA)
    lum = im.mean(2); b = cv2.GaussianBlur(np.minimum(lum, np.median(lum) * 1e4), (0, 0), 6); y, x = np.unravel_index(np.argmax(b), b.shape)
    el = (1 - (y + .5) / HH) * 90; im = np.roll(im, W // 2 - x, 1)                    # sun sits in the centre column
    mean = np.median(im.mean(2)[: int(HH * .95)]); im = im / mean * level
    im = np.minimum(im, level * 14)
    # keep the last rows clean: the source horizon can hold a hard dark line
    lo = cv2.resize(im, (512, 128), interpolation=cv2.INTER_AREA); pad = np.concatenate([lo[:, -64:], lo, lo[:, :64]], 1)
    small = cv2.resize(cv2.GaussianBlur(pad, (0, 0), 9, borderType=cv2.BORDER_REPLICATE)[:, 64:-64], (64, 16), interpolation=cv2.INTER_AREA); s3 = np.concatenate([small[:, -4:], small, small[:, :4]], 1)
    up = cv2.resize(s3, (72 * 64, HH), interpolation=cv2.INTER_LINEAR)[:, 256:-256]
    r = np.log2(np.maximum(im, 1e-6) / np.maximum(up, 1e-6)); v = np.clip((r + OFF) / STOPS, 0, 1) * 255
    v = np.clip(v + np.random.default_rng(1).uniform(-.5, .5, v.shape), 0, 255)
    cv2.imwrite(f'{OUT}/sky_{k}.webp', np.rint(v).astype('u1')[:, :, ::-1], [cv2.IMWRITE_WEBP_QUALITY, 94])
    a = np.ones((16, 64, 4), 'f2'); a[:, :, :3] = small; a.tofile(f'{OUT}/sky_{k}.bin')
    e, _ = dirs(16, 64); w = np.cos(e) * np.sin(e); amb = (small * w[..., None]).sum((0, 1)) / (w.sum() * 64)
    return k, {'el': round(float(el), 1), 'sun': sun, 'amb': [round(float(q), 4) for q in amb], 'night': night}
def mat(n):
    f = json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.polyhaven.com/files/{n}', headers=H), timeout=60)) if not os.path.exists(f'{C}/{n}_r.jpg') else None
    P = {s: (get(f[k]['1k']['jpg']['url'], f'{n}_{s}.jpg') if f else f'{C}/{n}_{s}.jpg') for k, s in (('Diffuse', 'd'), ('nor_gl', 'n'), ('Rough', 'r'))}
    d = (cv2.imread(P['d']).astype('f4') / 255) ** 2.2
    lo = cv2.resize(cv2.GaussianBlur(np.tile(cv2.resize(d, (64, 64), interpolation=cv2.INTER_AREA), (3, 3, 1)), (0, 0), 12)[64:128, 64:128], (1024, 1024), interpolation=cv2.INTER_LINEAR); d = d / (lo ** .7) ; d = d / d.mean((0, 1)) * .22  # flatten big stains, fix the mean
    d = cv2.resize(np.clip(d, 0, 1) ** (1 / 2.2) * 255, (512, 512), interpolation=cv2.INTER_AREA)
    nn = cv2.resize(cv2.imread(P['n']), (512, 512), interpolation=cv2.INTER_AREA); rr = cv2.resize(cv2.imread(P['r'], 0), (512, 512), interpolation=cv2.INTER_AREA)
    return d.astype('u1'), np.dstack([rr, nn[:, :, 1], nn[:, :, 2]])  # BGR = rough, ny, nx
def water(n=512):
    """Tileable wind waves from a random-phase ocean spectrum. Normal in RG, height in the colour sheet."""
    r = np.random.default_rng(7); k = np.fft.fftfreq(n, 1 / n); kx, ky = np.meshgrid(k, k); K = np.hypot(kx, ky); K[0, 0] = 1
    c = (kx * .8 + ky * .6) / K; A = np.where((K > 1.5) & (K < 170), K ** -2.05 * np.exp(-(3.2 / K) ** 2) * (.18 + c ** 2), 0)
    h = np.fft.ifft2(A * np.exp(2j * np.pi * r.random((n, n)))).real; h = h - np.abs(h) * .25; h = (h - h.mean()) / h.std()
    gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)), (np.roll(h, -1, 0) - np.roll(h, 1, 0)); s = np.hypot(gx, gy).std() * 1.6; N = np.dstack([-gx / s, -gy / s, np.full_like(h, 2.2)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
    return np.dstack([np.clip(h * 40 + 128, 0, 255)] * 3).astype('u1'), np.dstack([np.full((n, n), 20), N[:, :, 1] * 127 + 128, N[:, :, 0] * 127 + 128]).astype('u1')
with cf.ThreadPoolExecutor(4) as ex:
    m = ex.map(mat, MATS); meta = dict(ex.map(sky, SKIES)); m = list(m) + [water()]
cv2.imwrite(f'{OUT}/mat_c.webp', np.vstack([a for a, _ in m]), [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(f'{OUT}/mat_n.webp', np.vstack([b for _, b in m]), [cv2.IMWRITE_WEBP_QUALITY, 84])
json.dump({'stops': STOPS, 'off': OFF, 'skies': meta}, open(f'{OUT}/skies.json', 'w'))
for k, v in meta.items(): print(k, v)
