#!/usr/bin/env python3
"""Refresh data/instagram.json and assets/instagram/*.jpg from the Avenue 88 Instagram account.

Uses the Instagram API with Instagram Login (graph.instagram.com). Needs a long-lived access token
in the IG_ACCESS_TOKEN environment variable (a GitHub Actions secret). Each run also refreshes the
token so it does not expire; if Instagram returns a different token string and GH_SECRETS_TOKEN is
set, the new token is saved back to the repository secret.
"""
import json, os, re, sys, urllib.request, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "instagram.json")
IMG = os.path.join(ROOT, "assets", "instagram")
COUNT = 6
TOKEN = os.environ.get("IG_ACCESS_TOKEN", "").strip()

def get(url, params):
    with urllib.request.urlopen(url + "?" + urllib.parse.urlencode(params), timeout=60) as r:
        return json.load(r)

def headline(caption):
    """First line of the caption, without hashtags, kept short for the card."""
    line = next((l.strip() for l in (caption or "").splitlines() if l.strip()), "")
    line = re.sub(r"(?:^|\s)#\S+", "", line).strip()
    if len(line) > 90:
        line = line[:88].rsplit(" ", 1)[0].rstrip(",.;:-–") + "…"
    return line

if not TOKEN:
    print("::notice::IG_ACCESS_TOKEN is not set yet; skipping the Instagram sync.")
    sys.exit(0)

# 1. Keep the token alive (long-lived tokens last 60 days; refreshing resets the clock).
try:
    r = get("https://graph.instagram.com/refresh_access_token", {"grant_type": "ig_refresh_token", "access_token": TOKEN})
    new = r.get("access_token", "")
    print("Token refreshed; valid for about", int(r.get("expires_in", 0)) // 86400, "days.")
    if new and new != TOKEN:
        with open(os.environ.get("GITHUB_OUTPUT", os.devnull), "a") as f:
            f.write("new_token_changed=true\n")
        with open(os.path.join(ROOT, ".ig_new_token"), "w") as f:
            f.write(new)
        TOKEN = new
except Exception as e:
    print("::warning::Could not refresh the Instagram token:", e)

# 2. Latest posts.
try:
    d = get("https://graph.instagram.com/me/media", {
        "fields": "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp",
        "limit": 12, "access_token": TOKEN})
except urllib.error.HTTPError as e:
    sys.exit(f"::error::Instagram API error {e.code}: {e.read().decode(errors='replace')[:300]}")

posts, keep = [], set()
os.makedirs(IMG, exist_ok=True)
for m in d.get("data", []):
    link = m.get("permalink", "")
    code = re.search(r"/(?:p|reel|tv)/([A-Za-z0-9_-]+)", link)
    pic = m.get("thumbnail_url") if m.get("media_type") == "VIDEO" else m.get("media_url")
    if not code or not pic:
        continue
    code = code.group(1)
    path = os.path.join(IMG, code + ".jpg")
    if not os.path.exists(path):
        try:
            with urllib.request.urlopen(pic, timeout=60) as r, open(path, "wb") as f:
                f.write(r.read())
        except Exception as e:
            print("::warning::Could not download image for", code, e)
            continue
    keep.add(code + ".jpg")
    kind = {"VIDEO": "reel", "CAROUSEL_ALBUM": "carousel"}.get(m.get("media_type"), "photo")
    url = f"https://www.instagram.com/{'reel' if kind == 'reel' else 'p'}/{code}/"
    posts.append({"url": url, "type": kind, "caption": headline(m.get("caption")) or "View on Instagram",
                  "image": f"assets/instagram/{code}.jpg", "posted": m.get("timestamp", "")[:10]})
    if len(posts) == COUNT:
        break

if not posts:
    sys.exit("::error::Instagram returned no posts; leaving the website as it is.")

# 3. Write the list and remove images no longer shown.
with open(DATA, "w") as f:
    json.dump(posts, f, ensure_ascii=False, indent=2)
    f.write("\n")
for name in os.listdir(IMG):
    if name.endswith(".jpg") and name not in keep:
        os.remove(os.path.join(IMG, name))
print("Wrote", len(posts), "posts:", ", ".join(p["caption"][:40] for p in posts))
