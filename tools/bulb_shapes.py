"""Turns the traced outlines from Shadowcraft into smooth paths for the fireflies in Bulb.
python3 tools/bulb_shapes.py writes src/bulb/shapes.js"""
import json, pathlib, math
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'tools/ravel_motifs.py').read_text(); NAMES = eval(src[src.index('{', src.index('NAMES')):src.index('}', src.index('NAMES')) + 1])
shapes = json.load(open(root / 'public/shadowcraft/shapes.json')); out = []
def length(p): return sum(math.dist(p[i], p[i - 1]) for i in range(len(p)))
def resample(p, n):
    L = length(p); step = L / n; res = []; acc = 0; need = 0
    for i in range(len(p)):
        a, b = p[i], p[(i + 1) % len(p)]; d = math.dist(a, b)
        while need <= acc + d and len(res) < n:
            k = (need - acc) / d if d else 0; res.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)); need += step
        acc += d
    return res
for k, name in NAMES.items():
    rings = sorted(([(r[i], -r[i + 1]) for i in range(0, len(r), 2)] for r in shapes[k]), key=length, reverse=True); big = length(rings[0]); keep = [r for r in rings if length(r) > big * 0.09][:3]; xs = [p[0] for r in keep for p in r]; ys = [p[1] for r in keep for p in r]; cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2; s = 500 / max(max(xs) - min(xs), max(ys) - min(ys)); res = []
    for r in keep:
        p = resample(r, 240); m = len(p); p = [tuple(sum(p[(i + j) % m][c] * w for j, w in ((-2, 1), (-1, 3), (0, 4), (1, 3), (2, 1))) / 12 for c in (0, 1)) for i in range(m)]; p = resample(p, max(24, round(110 * length(r) / big))); res.append([v for x, y in p for v in (round((x - cx) * s), round((y - cy) * s))])
    out.append(f"  {{ id: {k!r}, name: {name!r}, rings: {json.dumps(res, separators=(',', ':'))} }},")
(root / 'src/bulb/shapes.js').write_text('/** What the fireflies draw, made by tools/bulb_shapes.py. Rings of x, y in -500..500. */\nexport const SHAPES = [\n' + '\n'.join(out) + '\n];\n'); print(len(out))
