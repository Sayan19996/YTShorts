"""Paint one realistic illustration per scene with a free text-to-image service.
Usage: python scripts/images.py stories/001-norse-fenrir.json
Writes build/<id>/img_<n>.jpg. render.mjs reuses a neighbouring painting for any scene that failed,
and only falls back to the SVG cartoon when no scene could be painted.

Providers, in order:
  1. Cloudflare Workers AI, FLUX.1 schnell (free daily allowance): set CF_ACCOUNT_ID and CF_API_TOKEN.
  2. Pollinations (free; anonymous use is heavily rate limited, a free token from
     https://auth.pollinations.ai lifts that): optional POLLINATIONS_TOKEN.
Override the art style for all stories with the ART_STYLE environment variable.
"""
import base64, hashlib, json, os, pathlib, re, sys, time, urllib.parse
import requests

ROOT = pathlib.Path(__file__).resolve().parent.parent
STYLE = os.environ.get("ART_STYLE",
    "cinematic semi-realistic digital painting, epic mythology illustration, dramatic volumetric lighting, "
    "rich color, highly detailed faces, vertical 9:16 composition, subject centered in the upper two thirds, "
    "no text, no letters, no watermark, no border")

story = json.loads(pathlib.Path(sys.argv[1]).read_text())
out = ROOT / "build" / story["id"]
out.mkdir(parents=True, exist_ok=True)
seed = int(hashlib.sha256(story["id"].encode()).hexdigest()[:6], 16)  # same seed per story keeps the look consistent
chars = story.get("characters", "")
CF_ACC, CF_TOK = os.environ.get("CF_ACCOUNT_ID"), os.environ.get("CF_API_TOKEN")
POLL_TOK = os.environ.get("POLLINATIONS_TOKEN")

def relevant_chars(scene_prompt):
    """Only describe characters that appear in this scene, so they don't leak into scenes without them."""
    keep = []
    for seg in re.split(r"(?<=\.)\s+(?=[A-Z][\w' -]+:)", chars):
        name, _, desc = seg.partition(":")
        head = re.split(r",| with | in | holding ", desc.strip())[0].split()  # e.g. "colossal grey wolf" -> "wolf"
        words = {name.strip().lower()} | ({head[-1].lower()} if head else set())
        if any(re.search(rf"\b{re.escape(w)}\b", scene_prompt.lower()) for w in words if w):
            keep.append(seg.strip())
    return " ".join(keep)

def cloudflare(prompt, i):
    r = requests.post(f"https://api.cloudflare.com/client/v4/accounts/{CF_ACC}/ai/run/@cf/black-forest-labs/flux-1-schnell",
                      headers={"Authorization": f"Bearer {CF_TOK}"}, json={"prompt": prompt[:2000], "steps": 8, "seed": seed + i}, timeout=120)
    if r.status_code != 200:
        return None, f"HTTP {r.status_code} {r.text[:120]}"
    img = r.json().get("result", {}).get("image")
    return (base64.b64decode(img), None) if img else (None, "no image in response")

def pollinations(prompt, i):
    url = ("https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt[:1800]) +
           f"?width=1080&height=1920&seed={seed}&model=flux&nologo=true&enhance=false")
    r = requests.get(url, timeout=180, headers={"Authorization": f"Bearer {POLL_TOK}"} if POLL_TOK else {})
    if r.status_code == 200 and r.headers.get("content-type", "").startswith("image"):
        return r.content, None
    return None, f"HTTP {r.status_code}"

providers = ([("cloudflare", cloudflare)] if CF_ACC and CF_TOK else []) + [("pollinations", pollinations)]
ok = 0
for i, sc in enumerate(story["scenes"]):
    if not sc.get("image"):
        continue
    dest = out / f"img_{i}.jpg"
    if dest.exists() and dest.stat().st_size > 20000:
        ok += 1; continue
    who = relevant_chars(sc["image"])
    prompt = f"{sc['image']}. {story.get('culture', '')} mythology." + (f" {who}" if who else "") + f" Style: {STYLE}"
    done = False
    for name, fn in providers:
        for attempt in range(3):
            try:
                data, err = fn(prompt, i)
            except requests.RequestException as e:
                data, err = None, e.__class__.__name__
            if data and len(data) > 20000:
                dest.write_bytes(data); ok += 1; done = True
                print(f"image {i} ok via {name} ({len(data) // 1024} KB)"); break
            print(f"image {i} {name} attempt {attempt + 1}: {err or 'image too small'}")
            time.sleep(6 * (attempt + 1))
        if done: break
    if not done:
        print(f"image {i} failed on every provider")
print(f"{ok}/{len(story['scenes'])} scene images ready")
