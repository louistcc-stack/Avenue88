#!/usr/bin/env python3
"""Build data/hdb-resale/*.json: HDB resale transactions for the last 24 months (data.gov.sg).

Output, one small file per town so the valuation page only loads what it needs:
  data/hdb-resale/index.json      {"updated": ..., "from": "YYYY-MM", "to": "YYYY-MM", "streets": {STREET: [TOWN_SLUG, ...]}}
  data/hdb-resale/<town>.json     {"town": NAME, "rows": [[month, block, street_idx, type, storey, sqm, lease_start, price], ...], "streets": [STREET, ...]}
"""
import json, os, re, sys, time, datetime, urllib.request, urllib.parse
RES = "d_8b84c4ee58e3cfc0ece0d773c8ca6abc"  # Resale flat prices based on registration date from Jan-2017 onwards
MONTHS = 24
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "hdb-resale")
TYPES = {"1 ROOM": "1R", "2 ROOM": "2R", "3 ROOM": "3R", "4 ROOM": "4R", "5 ROOM": "5R", "EXECUTIVE": "EX", "MULTI-GENERATION": "MG"}

def get(params):
    q = urllib.parse.urlencode(params)
    for a in range(6):
        try:
            with urllib.request.urlopen("https://data.gov.sg/api/action/datastore_search?" + q, timeout=60) as r:
                return json.load(r)["result"]
        except Exception as e:
            print("retry", a + 1, e, file=sys.stderr); time.sleep(10 * (a + 1))
    sys.exit("data.gov.sg fetch failed")

def month_list(n):
    now = datetime.datetime.now(datetime.timezone.utc)
    m = now.year * 12 + now.month - 1
    return [f"{(m - i) // 12}-{(m - i) % 12 + 1:02d}" for i in range(n)]

def slug(town): return re.sub(r"[^a-z0-9]+", "-", town.lower()).strip("-")

rows_by_town, streets = {}, {}
months = month_list(MONTHS)
for mo in months:
    off = 0
    while True:
        r = get({"resource_id": RES, "limit": 5000, "offset": off, "filters": json.dumps({"month": mo})})
        for rec in r["records"]:
            town, street = rec["town"].strip(), rec["street_name"].strip().upper()
            t = rows_by_town.setdefault(town, {"rows": [], "streets": []})
            if street not in t["streets"]: t["streets"].append(street)
            streets.setdefault(street, set()).add(slug(town))
            try:
                t["rows"].append([rec["month"], rec["block"].strip().upper(), t["streets"].index(street),
                                  TYPES.get(rec["flat_type"].strip().upper(), rec["flat_type"]), rec["storey_range"].replace(" TO ", "-"),
                                  float(rec["floor_area_sqm"]), int(rec["lease_commence_date"]), int(float(rec["resale_price"]))])
            except (KeyError, ValueError) as e:
                print("skip", rec, e, file=sys.stderr)
        off += len(r["records"])
        if not r["records"] or off >= r.get("total", 0): break
        time.sleep(1.5)
    print(mo, sum(len(t["rows"]) for t in rows_by_town.values()), file=sys.stderr)
    time.sleep(1.5)

total = sum(len(t["rows"]) for t in rows_by_town.values())
if total < 5000: sys.exit(f"only {total} rows; not overwriting data")
os.makedirs(OUT, exist_ok=True)
for town, t in rows_by_town.items():
    t["rows"].sort(key=lambda x: x[0], reverse=True)
    with open(os.path.join(OUT, slug(town) + ".json"), "w") as f:
        json.dump({"town": town, "streets": t["streets"], "rows": t["rows"]}, f, separators=(",", ":"))
with open(os.path.join(OUT, "index.json"), "w") as f:
    json.dump({"updated": datetime.date.today().isoformat(), "from": months[-1], "to": months[0],
               "source": "HDB resale flat prices, data.gov.sg", "streets": {k: sorted(v) for k, v in sorted(streets.items())}}, f, separators=(",", ":"))
print("wrote", total, "rows,", len(rows_by_town), "towns")
