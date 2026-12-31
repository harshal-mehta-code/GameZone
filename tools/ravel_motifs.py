"""Turns the traced outlines from Shadowcraft into little knitted pictures for Ravel.
python3 tools/ravel_motifs.py [sheet.png] writes src/ravel/motifs.js"""
import json, sys, pathlib
from PIL import Image, ImageDraw, ImageChops
root = pathlib.Path(__file__).resolve().parent.parent
NAMES = {'rabbit':'Rabbit','squirrel':'Squirrel','deer':'Stag','snail':'Snail','mushroom':'Mushroom','maple-leaf':'Maple leaf','sailboat':'Sailboat','dolphin':'Dolphin','octopus':'Octopus','crab':'Crab','anchor':'Anchor','swan':'Swan','shark':'Shark','teapot':'Teapot','umbrella':'Umbrella','trophy-cup':'Cup','elephant':'Elephant','giraffe':'Giraffe','camel':'Camel','flamingo':'Flamingo','palm-tree':'Palm tree','cactus':'Cactus','diplodocus':'Long neck','dinosaur-rex':'T. rex','guitar':'Guitar','musical-note':'Note','rooster':'Rooster','goose':'Goose','cat':'Cat','sitting-dog':'Dog','butterfly':'Butterfly','rose':'Rose','chess-knight':'Knight','whale-tail':'Whale tail','owl':'Owl','oak':'Oak','hedgehog':'Hedgehog','castle':'Castle','tortoise':'Tortoise','heron':'Heron','horse':'Horse','unicorn':'Unicorn','elephant':'Elephant','magic-lamp':'Lamp','helicopter':'Helicopter','snake':'Snake'}
shapes = json.load(open(root / 'public/shadowcraft/shapes.json')); out = {}
for k, name in NAMES.items():
    S = 1024; im = Image.new('1', (S, S))
    for r in shapes[k]:
        l = Image.new('1', (S, S)); ImageDraw.Draw(l).polygon([(S / 2 + r[i] * 0.44, S / 2 - r[i + 1] * 0.44) for i in range(0, len(r), 2)], fill=1); im = ImageChops.logical_xor(im, l)
    im = im.convert('L'); im = im.crop(im.getbbox()); w, h = im.size; n = 18 / max(w, h); W, H = max(8, round(w * n)), max(8, round(h * n)); g = im.resize((W, H), Image.BOX).load()
    out[k] = {'name': name, 'w': W + 2, 'rows': ['0' * (W + 2)] + ['0' + ''.join('1' if g[x, y] > 112 else '0' for x in range(W)) + '0' for y in range(H)] + ['0' * (W + 2)]}
(root / 'src/ravel/motifs.js').write_text('/** Little pictures to knit, made by tools/ravel_motifs.py. */\nexport const MOTIFS = [\n' + ''.join(f"  {{ id: {k!r}, name: {v['name']!r}, w: {v['w']}, bits: {''.join(v['rows'])!r} }},\n" for k, v in out.items()) + '];\n')
if len(sys.argv) > 1:
    s = Image.new('RGB', (9 * 150, 7 * 150), '#234'); 
    for i, v in enumerate(out.values()):
        for y, r in enumerate(v['rows']):
            for x, c in enumerate(r):
                if c == '1': s.paste('#fe9', (i % 9 * 150 + x * 7, i // 9 * 150 + y * 7, i % 9 * 150 + x * 7 + 6, i // 9 * 150 + y * 7 + 6))
    s.save(sys.argv[1])
