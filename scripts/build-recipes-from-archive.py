import csv
import json
import os
import re

PATH = r"d:\jidd\archive\gym_recipes_150.csv"
OUT = r"d:\jidd\src\data\recipes.json"

with open(PATH, encoding="utf-8-sig", errors="replace") as f:
    rows = list(csv.DictReader(f))


def clean_text(s):
    s = (s or "").replace("\xa0", " ")
    s = re.sub(r"[\t\r]+", " ", s)
    s = re.sub(r"\s+,", ",", s)
    s = re.sub(r" +", " ", s)
    return s.strip()


def parse_ingredients(raw):
    items = []
    for line in (raw or "").splitlines():
        c = clean_text(line)
        if len(c) >= 3 and not c.lower().startswith("for "):
            items.append(c[:115])
    return items[:14]


def parse_steps(raw):
    txt = clean_text(raw)
    parts = re.split(r"(?<=[.!?])\s+", txt)
    steps = [p.strip() for p in parts if len(p.strip()) >= 10]
    return [s[:220] for s in steps[:10]]


def est_price(name, diet):
    n = name.lower()
    if re.search(r"mutton|lamb|prawn|shrimp|salmon|pomfret|surmai|crab", n):
        return 120
    if re.search(r"chicken|fish|tuna|keema", n):
        return 75
    if re.search(r"paneer|tofu|mushroom", n):
        return 60
    if re.search(r"egg|anda|omelette|bhurji", n):
        return 35
    if re.search(r"soya|soy|dal|rajma|chana|chole|moong|sprout|besan|oats|khichdi|lobia", n):
        return 30
    return 40 if diet == "veg" else 65


def num(v, default=0.0):
    try:
        return float(v)
    except Exception:
        return default


recipes = []
for idx, r in enumerate(rows):
    name = clean_text(r.get("name", "")).replace(" Recipe", "").strip()
    if not name:
        continue
    diet_raw = (r.get("diet_type") or r.get("diet") or "").lower()
    is_nonveg = (
        ("non" in diet_raw)
        or ("egg" in diet_raw)
        or bool(
            re.search(
                r"\b(chicken|egg|anda|fish|mutton|prawn|shrimp|keema|lamb|meat|tuna|salmon|rohu|pomfret|surmai|tilapia)\b",
                name.lower(),
            )
        )
    )
    diet = "nonveg" if is_nonveg else "veg"
    pro = num(r.get("protein_total_g"), 0)
    wt = max(120.0, num(r.get("ingredient_weight_g"), 300))
    mins = int(round(num(r.get("total_minutes"), 0)))
    if mins <= 0:
        m = re.search(r"(\d+)", r.get("prep_time", ""))
        mins = int(m.group(1)) if m else 25

    servings = max(1, min(4, round(wt / 280)))
    pro_srv = round(max(4.0, min(60.0, pro / servings)), 1)
    cal_srv = int(round(max(150, min(600, pro_srv * 10 + (160 if diet == "veg" else 120)))))
    hp = ("high protein" in (r.get("diet") or "").lower()) or pro_srv >= 14
    img = (r.get("image_url") or "").strip()

    recipes.append(
        {
            "id": f"gym150-{idx}",
            "name": name[:75],
            "diet": diet,
            "prepMinutes": mins,
            "highProtein": hp,
            "priceInr": est_price(name, diet),
            "calories": cal_srv,
            "protein": pro_srv,
            "carbs": int(round(max(4, (cal_srv - pro_srv * 4) * 0.45 / 4))),
            "fat": int(round(max(3, (cal_srv - pro_srv * 4) * 0.55 / 9))),
            "proteinSource": clean_text(r.get("main_protein_sources", ""))[:80],
            "servings": servings,
            "imageUrl": img if img.startswith("http") else "",
            "ingredients": parse_ingredients(r.get("ingredients", "")),
            "steps": parse_steps(r.get("instructions", "")),
        }
    )

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(recipes, f, ensure_ascii=False, separators=(",", ":"))

print(f"Saved: {len(recipes)} recipes ({os.path.getsize(OUT) / 1024:.1f} KB)")
