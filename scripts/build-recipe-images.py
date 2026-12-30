import csv
import os
import re
from urllib.parse import urlparse
from PIL import Image

CSV_PATH = r"d:\jidd\archive\gym_recipes_150.csv"
SRC_DIR = r"d:\jidd\archive\data\data"
OUT_DIR = r"d:\jidd\assets\recipes"
MAP_OUT = r"d:\jidd\src\logic\recipeImages.ts"

os.makedirs(OUT_DIR, exist_ok=True)

files = os.listdir(SRC_DIR)
by_base = {}
for fn in files:
    base = re.sub(r"^\d+\.", "", fn).lower()
    by_base[base] = fn

rows = list(csv.DictReader(open(CSV_PATH, encoding="utf-8-sig", errors="replace")))

entries = []
total_out = 0

for idx, r in enumerate(rows):
    url = (r.get("image_url") or "").strip()
    bn = os.path.basename(urlparse(url).path).lower()
    src_fn = by_base.get(bn)
    if not src_fn:
        continue
    src_path = os.path.join(SRC_DIR, src_fn)
    out_fn = f"gym150-{idx}.jpg"
    out_path = os.path.join(OUT_DIR, out_fn)

    with Image.open(src_path) as im:
        im = im.convert("RGB")
        im.thumbnail((360, 270), Image.Resampling.LANCZOS)
        im.save(out_path, "JPEG", quality=68, optimize=True)

    total_out += os.path.getsize(out_path)
    entries.append(f"  'gym150-{idx}': require('../../assets/recipes/{out_fn}'),")

with open(MAP_OUT, "w", encoding="utf-8") as f:
    f.write("/** Compressed offline thumbnails for the 150 curated gym recipes. */\n")
    f.write("export const RECIPE_IMAGES: Record<string, number> = {\n")
    f.write("\n".join(entries) + "\n")
    f.write("};\n")

print(f"Compressed & mapped: {len(entries)} / {len(rows)} images ({total_out / (1024*1024):.2f} MB)")
