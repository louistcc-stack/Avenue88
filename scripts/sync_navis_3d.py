#!/usr/bin/env python3
"""Copy the Navis Living Group 3D new launch tools into 3d/ for the Avenue 88 New Launches page.

Source: https://www.navislivinggroup.com (Navis, a division of Huttons Asia). Run weekly so
the stacks, availability and prices stay in step with Navis. For each project it saves:
  3d/<slug>/index.html  the 3D page, pointing at our copy of the engine
  3d/<slug>/data.js     the project data, with "Back" pointing to our New Launches page and
                        the enquiry buttons going to Avenue 88 (agent edition, see 3d/agent.js)
  3d/img/<slug>.jpg     the card image
and 3d/engine/ (shared 3D engine) and 3d/projects.json (the list our page reads).
"""
import json, os, re, sys, urllib.request
BASE = "https://www.navislivinggroup.com"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "3d")

def get(path, binary=False):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "Avenue88-site-sync"})
    with urllib.request.urlopen(req, timeout=120) as r:
        b = r.read()
    return b if binary else b.decode("utf-8")

def save(rel, data):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "wb" if isinstance(data, bytes) else "w") as f: f.write(data)

projects = json.loads(get("/projects/projects.json"))
if not projects: sys.exit("Navis returned no projects; leaving 3d/ as it is.")

# shared engine
page0 = get(projects[0]["link"])
eng = {m.group(1): m.group(2) for m in re.finditer(r'"/engine/(model\.(?:js|css))\?v=([0-9a-f]+)"', page0)}
for name in ("model.js", "model.css"):
    save("engine/" + name, get("/engine/" + name))

out, keep = [], set()
for p in projects:
    slug = os.path.splitext(os.path.basename(p["image"]))[0] if p.get("image") else p["link"].strip("/").split("/")[-1]
    keep.add(slug)
    html = get(p["link"])
    m = re.search(r'src="([^"]*data\.js)(?:\?v=([0-9a-f]+))?"', html)
    if not m: print("::warning::no data file for", p["name"]); continue
    data_src = m.group(1) if m.group(1).startswith("/") else p["link"].rstrip("/") + "/" + m.group(1)
    raw = get(data_src)
    d = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])
    d["home"] = "../../launches.html#models"; d["homeLabel"] = "New Launches"
    d["agentEdition"] = True
    d.pop("ack", None)                      # Navis's own sign-in record; it has no server here
    if isinstance(d.get("inside"), str) and d["inside"].startswith("/"):
        d["inside"] = BASE + d["inside"]    # the unit walkthrough stays on Navis
    save(slug + "/data.js", "window.PROJECT = " + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
    # page: same markup as Navis, our paths, no Navis analytics, plus our agent file
    h = re.sub(r'<script[^>]*_vercel[^>]*>\s*</script>\s*', "", html)
    h = re.sub(r'<script>window\.va[^<]*</script>\s*', "", h)
    h = re.sub(r'"/engine/model\.css(\?v=[0-9a-f]+)?"', '"../engine/model.css?v=' + eng.get("model.css", "1") + '"', h)
    h = re.sub(r'<script src="[^"]*data\.js[^"]*"></script>', '<script src="data.js?v=' + (m.group(2) or "1") + '"></script>', h)
    h = re.sub(r'<script src="/engine/model\.js(\?v=[0-9a-f]+)?"></script>',
               '<script src="../agent.js?v=3"></script><script src="../engine/model.js?v=' + eng.get("model.js", "1") + '"></script>', h)
    h = h.replace("<head>", '<head>\n<meta name="robots" content="noindex, nofollow">', 1)
    if '"/engine/' in h or '"/projects/' in h or "data.js" not in h: sys.exit("::error::page layout changed for " + p["name"] + "; not overwriting")
    save(slug + "/index.html", h)
    if p.get("image"): save("img/" + slug + ".jpg", get(p["image"], binary=True))
    q = dict(p); q["link"] = "3d/" + slug + "/"; q["image"] = "3d/img/" + slug + ".jpg"; out.append(q)

save("projects.json", json.dumps(out, ensure_ascii=False, indent=1) + "\n")
# drop projects Navis no longer lists
for name in os.listdir(OUT):
    full = os.path.join(OUT, name)
    if os.path.isdir(full) and name not in keep | {"engine", "img"}:
        import shutil; shutil.rmtree(full)
for name in os.listdir(os.path.join(OUT, "img")):
    if os.path.splitext(name)[0] not in keep: os.remove(os.path.join(OUT, "img", name))
print("Synced", len(out), "projects:", ", ".join(x["name"] for x in out))
# rebuild the plain-text project pages, the cards on launches.html, sitemap.xml and llms.txt
import subprocess; subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "build_launch_pages.py")], check=True)
