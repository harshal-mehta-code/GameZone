"""Packs CC0 photo materials and scanned props from Poly Haven for Marmalade.
    python tools/town_textures.py <download-cache-dir>        (needs numpy, opencv-python-headless)
mat_c / mat_n: vertical strips, one 512px tile per material: colour normalised round mid grey, normal xy + roughness.
Props: colour maps 256px in props_c.webp, geometry by tools/props.mjs."""
import concurrent.futures as cf, json, os, sys, urllib.request
import cv2, numpy as np
C = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'marmalade', 'gfx'); os.makedirs(C, exist_ok=True); H = {'User-Agent': 'gamezone-build'}
MATS = ['painted_plaster_wall', 'white_stucco_02', 'plastered_stone_wall', 'old_stone_wall', 'cobblestone_floor_08', 'stone_pavers', 'clay_roof_tiles_02', 'blue_painted_planks', 'weathered_brown_planks', 'rough_wood', 'leafy_grass', 'park_dirt', 'rough_linen', 'bark_brown_02', 'coast_sand_01', 'green_metal_rust']
# name: longest side in the game (m, 0 = true size), triangles
PROPS = {'cardboard_box_01': 700, 'wine_barrel_01': 420, 'wicker_basket_01': 900, 'wooden_crate_02': 420, 'planter_pot_clay': 260, 'potted_plant_02': 1500, 'potted_plant_04': 700, 'street_lamp_01': 900, 'wooden_bucket_01': 420, 'watering_can_metal_01': 460, 'painted_wooden_chair_01': 500, 'painted_wooden_bench': 500, 'painted_wooden_table': 420, 'brass_pot_01': 300, 'ceramic_vase_01': 260, 'ceramic_vase_03': 260, 'wine_bottles_01': 500, 'jug_01': 300, 'wooden_lantern_01': 500, 'planter_box_01': 420, 'street_rat': 700, 'croissant': 260, 'garden_gnome': 600, 'lifebuoy': 360, 'treasure_chest': 700, 'rubber_duck_toy': 300, 'painted_wooden_stool': 300, 'concrete_cat_statue': 700, 'antique_ceramic_vase_01': 320, 'food_pomegranate_01': 200, 'wooden_bowl_01': 220, 'fishermans_hat': 260}
def get(url, name):
    p = os.path.join(C, name); os.makedirs(os.path.dirname(p), exist_ok=True)
    if not os.path.exists(p):
        for i in range(4):
            try: d = urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=60).read(); break
            except Exception as e:
                if i == 3: raise
        open(p, 'wb').write(d)
    return p
def files(n): return json.load(open(get(f'https://api.polyhaven.com/files/{n}', f'{n}.json')))
def mat(n):
    f = files(n); P = [get(f[k]['1k']['jpg']['url'], f'{n}_{s}.jpg') for k, s in (('Diffuse', 'd'), ('nor_gl', 'n'), ('Rough', 'r'))]
    d = (cv2.imread(P[0]).astype('f4') / 255) ** 2.2; lum = d.mean(); lo = cv2.resize(cv2.GaussianBlur(np.tile(cv2.resize(d, (64, 64), interpolation=cv2.INTER_AREA), (3, 3, 1)), (0, 0), 14)[64:128, 64:128], d.shape[1::-1], interpolation=cv2.INTER_LINEAR)
    d = d / lo ** .55; d = d / d.mean() * .215; d = cv2.resize(np.clip(d, 0, 1) ** (1 / 2.2) * 255, (512, 512), interpolation=cv2.INTER_AREA); nn = cv2.resize(cv2.imread(P[1]), (512, 512), interpolation=cv2.INTER_AREA); nn[:, :, 0] = cv2.resize(cv2.imread(P[2], 0), (512, 512), interpolation=cv2.INTER_AREA); return d.astype('u1'), nn
def prop(n):
    f = files(n)['gltf']['1k']['gltf']; get(f['url'], f'{n}/{n}.gltf'); [get(v['url'], f'{n}/{k}') for k, v in f['include'].items()]
if __name__ == '__main__':
    with cf.ThreadPoolExecutor(12) as ex: ms = list(ex.map(mat, MATS)); list(ex.map(prop, PROPS))
    cv2.imwrite(f'{OUT}/mat_c.webp', np.vstack([m[0] for m in ms]), [cv2.IMWRITE_WEBP_QUALITY, 80]); cv2.imwrite(f'{OUT}/mat_n.webp', np.vstack([m[1] for m in ms]), [cv2.IMWRITE_WEBP_QUALITY, 82]); json.dump(PROPS, open(f'{C}/props.json', 'w')); print([(f, os.path.getsize(f'{OUT}/{f}') // 1024) for f in os.listdir(OUT)])
