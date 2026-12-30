#!/usr/bin/env python3
"""Write a plain-text fact page for each 3D project, so search engines and AI tools can read and quote it.

Reads 3d/projects.json and 3d/<slug>/data.js (synced from Navis) and writes:
  project-<slug>.html      facts, unit types, stack facings, nearby places, FAQ, structured data
  launches.html            the 3D cards written into the page between <!--m3:start--> and <!--m3:end-->
  sitemap.xml, llms.txt    lists of the site's pages for search engines and AI tools
Run by scripts/sync_navis_3d.py after every sync; safe to run on its own.
"""
import html, json, os, re, datetime, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.environ.get("SITE_URL", "https://louistcc-stack.github.io/Avenue88/")
TODAY = datetime.date.today()
REG = {"CCR": "Core Central Region", "RCR": "Rest of Central Region", "OCR": "Outside Central Region", "EC": "executive condominium"}
PTS = ['north','north-north-east','north-east','east-north-east','east','east-south-east','south-east','south-south-east','south','south-south-west','south-west','west-south-west','west','west-north-west','north-west','north-north-west']
PT8 = ['north','north-east','east','south-east','south','south-west','west','north-west']
e = lambda s: html.escape(str(s), quote=True)
def pt16(b): return PTS[round(((b % 360) + 360) % 360 / 22.5) % 16]
def pt8(b): return PT8[round(((b % 360) + 360) % 360 / 45) % 8]
def clean(h):
    h = re.sub(r"<(?!/?(?:p|b|strong|ul|li|em)\b)[^>]+>", "", h or "")
    return re.sub(r"\s+", " ", h).strip()
def text(h): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h or ""))).strip()
def plural(n, w): return f"{n:,} {w}{'' if n == 1 else 's'}"
def money(k): return "$" + f"{k/1000:.2f}M" if k >= 1000 else "$" + f"{k:,.0f}K"

shell = open(os.path.join(ROOT, "news.html")).read()
HEAD_END = shell.index("<main>"); FOOT_START = shell.index("</main>")
nav_part = shell[shell.index("<body>"):HEAD_END]
foot_part = shell[FOOT_START:]
foot_part = foot_part.replace('<script src="js/main.js', '<script src="3d/agent.js?v=3"></script>\n<script src="js/main.js', 1)
css_v = re.search(r'css/style\.css\?v=([0-9a-z]+)', shell).group(1)

projects = json.load(open(os.path.join(ROOT, "3d", "projects.json")))
pages = []
for p in sorted(projects, key=lambda x: x["name"]):
    slug = p["link"].strip("/").split("/")[-1]
    raw = open(os.path.join(ROOT, "3d", slug, "data.js")).read()
    d = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])
    name = p["name"]; region = p["region"]; dist = p["district"]
    types = {t["id"]: t for t in d.get("types", [])}
    stacks = d.get("stacks", [])
    blocks = sorted({str(s["b"]) for s in stacks}, key=lambda b: (len(b), b))
    units_traced = sum(s["hi"] - s["lo"] + 1 for s in stacks)
    units = p.get("units") or units_traced
    top_floor = max((s["hi"] for s in stacks), default=0)
    # unit types, grouped by name
    tg = collections.OrderedDict()
    for s in stacks:
        t = types.get(s["t"], {"name": s["t"], "sqft": None, "bed": None})
        g = tg.setdefault(t["name"], {"bed": t.get("bed"), "sizes": set(), "stacks": 0, "units": 0, "faces": collections.Counter()})
        sz = s.get("sf") or t.get("sqft")
        if sz: g["sizes"].add(str(sz))
        g["stacks"] += 1; g["units"] += s["hi"] - s["lo"] + 1
        if "brg" in s: g["faces"][pt8(s["brg"])] += 1
    type_rows = sorted(tg.items(), key=lambda kv: (kv[1]["bed"] or 0, kv[0]))
    # facings
    face8 = collections.Counter(pt8(s["brg"]) for s in stacks if "brg" in s)
    face_units = collections.Counter()
    for s in stacks:
        if "brg" in s: face_units[pt8(s["brg"])] += s["hi"] - s["lo"] + 1
    unsure = sum(1 for s in stacks if s.get("sure") is False)
    top_faces = face_units.most_common(3)
    face_sentence = ", ".join(f"{f} ({plural(n, 'home')})" for f, n in top_faces)
    # availability and prices
    prices = d.get("prices") or {}; sold = set(d.get("sold") or [])
    avail = None
    if prices:
        allkeys = {f"{f:02d}{s['n']:02d}" for s in stacks for f in range(s["lo"], s["hi"] + 1)}
        open_k = [k for k in allkeys if k in prices and k not in sold]
        vals = [prices[k] for k in open_k if prices[k] and prices[k] > 1]
        avail = {"open": len(open_k), "total": len(allkeys), "lo": min(vals) if vals else None, "hi": max(vals) if vals else None,
                 "src": d.get("priceSource", ""), "asof": d.get("priceAsOf", "")}
    frompx = d.get("fromPx") or {}
    near = [a["name"] for a in d.get("around", []) if a.get("name")]
    dist_txt = [x["t"] for x in d.get("dists", []) if re.search(r"\bto\b", x.get("t", ""))]
    extras = [(x.get("title") or x.get("label"), clean(x.get("html"))) for x in d.get("extras", []) if x.get("html")]
    schools = next((text(h) for t, h in extras if t and "school" in t.lower()), "")
    url = f"project-{slug}.html"; model = p["link"]
    title = f"{name}: Stack Facings, Unit Types and 3D Model | Avenue 88"
    desc = (f"{name} ({region}, District {dist}, {p['area']}): {plural(units, 'home')} in {plural(len(blocks), 'block')}, "
            f"{p.get('tenure','')}. Which way every stack faces, unit types and sizes"
            + (", availability" if avail else "") + ", nearby places and a 3D model.")
    # FAQ
    faq = [
        (f"Which way do the units at {name} face?",
         f"By number of homes, the most common balcony facings are {face_sentence}." + (f" {plural(unsure, 'stack')} still to be confirmed against the floor plans." if unsure else "")
         + " The table on this page lists every stack."),
        (f"How many homes and blocks does {name} have?",
         f"{name} has {plural(units, 'home')}" + (f" in {plural(len(blocks), 'block')}" if blocks else "") + (f", up to {top_floor} storeys" if top_floor else "") + "."),
        (f"What unit types are there at {name}?",
         "; ".join(f"{n}" + (f" ({'–'.join(sorted(g['sizes'], key=lambda z: float(re.split('[–-]', z)[0])))} sq ft)" if g['sizes'] else "") for n, g in type_rows) + "."),
        (f"Is there a 3D model of {name}?",
         f"Yes. Avenue 88's 3D model of {name} shows every stack on the site plan, which way it faces, and where the sun falls inside the home through the day and year."),
    ]
    if schools: faq.append((f"Which primary schools are near {name}?", schools))
    if avail and avail["lo"]:
        faq.append((f"What are the prices at {name}?",
                    f"As at {avail['asof']}, {avail['open']:,} of {avail['total']:,} units were available, with asking prices from {money(avail['lo'])} to {money(avail['hi'])}. Prices change; ask us for the latest."))
    # page body
    B = []
    B.append(f'<p class="lead">{e(name)} is a {e(p.get("tenure",""))} {"executive condominium" if region == "EC" else "condominium in the " + REG.get(region, region)}'
             f' at {e(p["area"])}, District {dist}, with {plural(units, "home")}' + (f' in {plural(len(blocks), "block")}' if blocks else "") +
             '. Below: which way every stack faces, the unit types and sizes' + (', what is still available' if avail else '') +
             ', and what is nearby. Open the 3D model to see each stack on the site plan and how the sun moves through the home.</p>')
    B.append(f'<p><a class="btn gold" data-agentlink href="{e(model)}">Open the 3D model →</a></p>')
    rows = [("Region", f"{region} ({REG.get(region, region)})"), ("District", f"District {dist}"), ("Location", p["area"]),
            ("Tenure", p.get("tenure", "")), ("Homes", f"{units:,}"), ("Blocks", f"{len(blocks)}" if blocks else ""),
            ("Highest storey", str(top_floor) if top_floor else ""), ("Status", p.get("status", ""))]
    B.append("<h2>At a glance</h2><div class=\"art-table\"><table><tbody>" + "".join(f"<tr><th>{e(a)}</th><td>{e(b)}</td></tr>" for a, b in rows if b) + "</tbody></table></div>")
    if avail:
        s = f"As at {e(avail['asof'])}" + (f" ({e(avail['src'])})" if avail['src'] else "") + f", <b>{avail['open']:,} of {avail['total']:,} units</b> were available"
        if avail["lo"]: s += f", with asking prices from <b>{money(avail['lo'])}</b> to <b>{money(avail['hi'])}</b>"
        B.append(f"<h2>Availability</h2><p>{s}. Availability changes daily, so ask us for the latest before you decide.</p>")
    if frompx:
        B.append(f"<h2>Guide prices</h2><p>Lowest guide price by unit type" + (f", as at {e(d.get('fromAsOf'))}" if d.get('fromAsOf') else "") + ":</p><div class=\"art-table\"><table><thead><tr><th>Unit type</th><th>From</th></tr></thead><tbody>"
                 + "".join(f"<tr><td>{e(types.get(k, {'name': k})['name'])}</td><td>{e(v)}</td></tr>" for k, v in frompx.items()) + "</tbody></table></div>")
    B.append("<h2>Unit types and sizes</h2><div class=\"art-table\"><table><thead><tr><th>Unit type</th><th>Size (sq ft)</th><th>Stacks</th><th>Homes</th><th>Main facings</th></tr></thead><tbody>"
             + "".join(f"<tr><td>{e(n)}</td><td>{e('–'.join(sorted(g['sizes'], key=lambda z: float(re.split('[–-]', z)[0])))) if g['sizes'] else 'Not released'}</td><td>{g['stacks']}</td><td>{g['units']:,}</td><td>{e(', '.join(f for f, _ in g['faces'].most_common(2)))}</td></tr>" for n, g in type_rows)
             + "</tbody></table></div>")
    B.append(f"<h2>Which way do the stacks face?</h2><p>By number of homes, the most common balcony facings are {e(face_sentence)}."
             + (f" Facings for {plural(unsure, 'stack')} are still to be confirmed against the developer's floor plans." if unsure else "")
             + " Facing affects afternoon heat, views and noise; the 3D model shows the sun inside each unit month by month.</p>"
             + f"<details class=\"pj-more\"><summary>All {len(stacks)} stacks: block, unit type, storeys and facing</summary><div class=\"art-table\"><table><thead><tr><th>Stack</th><th>Block</th><th>Unit type</th><th>Storeys</th><th>Balcony faces</th></tr></thead><tbody>"
             + "".join(f"<tr><td>{s['n']:02d}</td><td>{e(s['b'])}</td><td>{e(types.get(s['t'], {'name': s['t']})['name'])}</td><td>{s['lo']}–{s['hi']}</td><td>{e(pt16(s['brg'])) if 'brg' in s else '–'}{' (to be confirmed)' if s.get('sure') is False else ''}</td></tr>" for s in sorted(stacks, key=lambda s: s['n']))
             + "</tbody></table></div></details>")
    if near or dist_txt or extras:
        B.append("<h2>What's nearby</h2>")
        if near: B.append("<p>Shown in the 3D model: " + e(", ".join(near)) + ".</p>")
        if dist_txt: B.append("<ul>" + "".join(f"<li>{e(x)}</li>" for x in dist_txt) + "</ul>")
        for t, h in extras:
            B.append(f"<h3>{e(t)}</h3>{h}")
    faq_html = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in faq)
    B.append(f'<section class="art-faq" aria-labelledby="faq-h"><h2 id="faq-h">Frequently asked questions</h2>{faq_html}</section>')
    B.append(f'<aside class="art-cta"><h2>Want a second opinion on {e(name)}?</h2><p>Tell us which stack you\'re looking at. We\'ll check its facing, the sun and the price against the rest of the project.</p>'
             f'<a class="btn btn-wa" data-agentwa data-lead="Fact page WhatsApp" data-project="{e(name)}" href="https://wa.me/6580830688?text={e(re.sub(" ", "%20", "Hi Avenue 88, I am looking at " + name + "."))}" target="_blank" rel="noopener">WhatsApp us</a></aside>')
    note = text(d.get("note", ""))
    B.append(f'<section class="art-src"><h2>About this page</h2><p>Prepared by Avenue 88 Property, Huttons Asia Pte Ltd (CEA Licence No. L3008899K). Facts checked {TODAY.strftime("%-d %B %Y")}. '
             f'Stack outlines, facings and unit types are traced from the developer\'s site plan and brochures for the 3D model (by Navis, a division of Huttons Asia). '
             f'They are indicative, not produced or endorsed by the developer, and can change without notice. {e(note)}</p></section>')
    others = [x for x in sorted(projects, key=lambda x: x["name"]) if x is not p]
    B.append('<nav class="art-more" aria-label="More projects"><h2>More new launches in 3D</h2><ul>' + "".join(f'<li><a href="project-{o["link"].strip("/").split("/")[-1]}.html">{e(o["name"])}</a> ({e(o["region"])}, District {o["district"]})</li>' for o in others) + '</ul></nav>')
    ld = [{"@context": "https://schema.org", "@type": "ApartmentComplex", "name": name, "url": SITE + url,
           "description": desc, "numberOfAccommodationUnits": units, "image": SITE + p["image"],
           "address": {"@type": "PostalAddress", "streetAddress": p["area"], "addressRegion": f"District {dist}", "addressCountry": "SG"},
           **({"geo": {"@type": "GeoCoordinates", "latitude": d["lat"], "longitude": d["lon"]}} if d.get("lat") else {}),
           "dateModified": TODAY.isoformat(),
           "provider": {"@type": "RealEstateAgent", "name": "Avenue 88 Property", "url": SITE, "telephone": "+6580830688", "parentOrganization": {"@type": "Organization", "name": "Huttons Asia Pte Ltd"}}},
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}]
    head = (f'<!doctype html>\n<html lang="en-SG">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n'
            f'<meta name="robots" content="noindex, nofollow">\n<title>{e(title)}</title>\n<meta name="description" content="{e(desc)}">\n'
            f'<link rel="canonical" href="{e(SITE + url)}">\n<meta property="og:type" content="website">\n<meta property="og:title" content="{e(title)}">\n'
            f'<meta property="og:description" content="{e(desc)}">\n<meta property="og:image" content="{e(p["image"])}">\n<meta name="theme-color" content="#FAF7F2">\n'
            f'<link rel="icon" href="img/favicon.png">\n<link rel="stylesheet" href="css/style.css?v={css_v}">\n'
            + "\n".join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False) + '</script>' for x in ld) + "\n</head>\n")
    body = (f'<main>\n<article class="art">\n<header class="art-head wrap narrow">\n<p class="eyebrow"><a href="launches.html#models">New launches</a> · {e(region)} · District {dist}</p>\n'
            f'<h1>{e(name)}: stack facings, unit types and 3D model</h1>\n<p class="art-meta">Avenue 88 Property · Facts checked {TODAY.strftime("%-d %B %Y")}</p>\n</header>\n'
            f'<figure class="art-cover wrap narrow"><a data-agentlink href="{e(model)}"><img src="{e(p["image"])}" alt="3D model of {e(name)} on its site plan" loading="eager"></a></figure>\n'
            f'<div class="art-body wrap narrow">\n' + "\n".join(B) + '\n</div>\n</article>\n')
    script = ('<script>(function(){var f=window.a88AgentLink||function(u){return u};document.querySelectorAll("[data-agentlink]").forEach(function(a){a.href=f(a.getAttribute("href"))});'
              'var A=window.AGENT;if(A){document.querySelectorAll("[data-agentwa]").forEach(function(a){a.href="https://wa.me/"+String(A.whatsapp).replace(/\\D/g,"")+"?text="+encodeURIComponent("Hi "+(window.A88_AGENT_ID?A.name.split(" ")[0]:"Avenue 88")+", I am looking at "+' + json.dumps(name) + '+".");if(window.A88_AGENT_ID)a.textContent="WhatsApp "+A.name.split(" ")[0]})}})();</script>\n')
    page = head + nav_part.replace("<body>", "<body>", 1) + body + foot_part.replace("</body>", script + "</body>", 1)
    open(os.path.join(ROOT, url), "w").write(page)
    pages.append((url, p, desc))

# remove fact pages for projects no longer listed
keep = {u for u, _, _ in pages}
for f in os.listdir(ROOT):
    if f.startswith("project-") and f.endswith(".html") and f not in keep:
        os.remove(os.path.join(ROOT, f))

# static cards in launches.html (the page script redraws them with filters)
L = open(os.path.join(ROOT, "launches.html")).read()
cards = "".join(
    f'<li><a class="m3-card" href="{e(p["link"])}"><div class="m3-shot"><img src="{e(p["image"])}" alt="" loading="lazy"></div><div class="m3-body">'
    f'<div class="m3-tags"><span>{e(p["region"])}</span><span>District {p["district"]}</span>' + (f'<span class="st{" now" if "now" in p.get("status","").lower() else ""}">{e(p["status"])}</span>' if p.get("status") else "") + '</div>'
    f'<h3>{e(p["name"])}</h3><p>{e(" · ".join(x for x in [p["area"], f"{p["units"]:,} homes" if p.get("units") else "", p.get("tenure","")] if x))}</p>'
    f'<p class="m3-tools">{e(p.get("tools",""))}</p><span class="m3-go">Open the 3D model →</span></div></a>'
    f'<a class="m3-facts" href="{e(u)}">Project facts</a></li>'
    for u, p, _ in pages)
if "<!--m3:start-->" in L:
    L = re.sub(r"<!--m3:start-->.*?<!--m3:end-->", "<!--m3:start-->" + cards + "<!--m3:end-->", L, flags=re.S)
else:
    L = L.replace('<ul class="m3-grid" id="m3-grid"></ul>', '<ul class="m3-grid" id="m3-grid"><!--m3:start-->' + cards + '<!--m3:end--></ul>', 1)
open(os.path.join(ROOT, "launches.html"), "w").write(L)

# sitemap and llms.txt
static = ["", "about.html", "sell.html", "launches.html", "valuation.html", "hdb-upgrading.html", "octa-score.html", "news.html"]
articles = sorted(f for f in os.listdir(ROOT) if f.endswith(".html") and f not in {"index.html", "transactions.html"} and f not in static and not f.startswith("project-"))
urls = static + articles + [u for u, _, _ in pages]
open(os.path.join(ROOT, "sitemap.xml"), "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "".join(f"  <url><loc>{e(SITE + u)}</loc><lastmod>{TODAY.isoformat()}</lastmod></url>\n" for u in urls) + "</urlset>\n")
def title_of(f):
    m = re.search(r"<title>(.*?)</title>", open(os.path.join(ROOT, f)).read(), re.S); return html.unescape(m.group(1)).split(" | ")[0].strip() if m else f
llms = ["# Avenue 88 Property", "", "> Avenue 88 Property is a team of Singapore property agents under Huttons Asia Pte Ltd (CEA Licence No. L3008899K), "
        "3 Bishan Place #05-01, Singapore 579838. WhatsApp +65 8083 0688. We help HDB upgraders, resale buyers and sellers, and new launch buyers.", "",
        "## New launches with 3D models", ""] + [f"- [{p['name']}]({SITE}{u}): {d}" for u, p, d in pages] + ["", "## Guides", ""] \
       + [f"- [{title_of(a)}]({SITE}{a})" for a in articles] + ["", "## Tools", "", f"- [Home valuation report]({SITE}valuation.html)",
       f"- [HDB upgrading calculator]({SITE}hdb-upgrading.html)", f"- [Octa Score for new launches]({SITE}octa-score.html)", ""]
open(os.path.join(ROOT, "llms.txt"), "w").write("\n".join(llms))
print("Wrote", len(pages), "fact pages, launches cards, sitemap.xml and llms.txt")
