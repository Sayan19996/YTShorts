"""Paint one realistic illustration per scene with a free text-to-image service (Pollinations, no key).
Usage: python scripts/images.py stories/001-norse-fenrir.json
Writes build/<id>/img_<n>.jpg. Scenes whose image fails fall back to the SVG cartoon props.
Override the art style for all stories with the ART_STYLE environment variable.
"""
import hashlib, json, os, pathlib, sys, time, urllib.parse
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
ok = 0
for i, sc in enumerate(story["scenes"]):
    if not sc.get("image"):
        continue
    dest = out / f"img_{i}.jpg"
    if dest.exists() and dest.stat().st_size > 20000:
        ok += 1; continue
    prompt = f"{sc['image']}. {story.get('culture', '')} mythology. Characters: {chars}. Style: {STYLE}"
    url = ("https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt[:1800]) +
           f"?width=1080&height=1920&seed={seed}&model=flux&nologo=true&enhance=false")
    for attempt in range(4):
        try:
            r = requests.get(url, timeout=180)
            if r.status_code == 200 and r.headers.get("content-type", "").startswith("image") and len(r.content) > 20000:
                dest.write_bytes(r.content); ok += 1
                print(f"image {i} ok ({len(r.content) // 1024} KB)"); break
            print(f"image {i} attempt {attempt + 1}: HTTP {r.status_code} {r.headers.get('content-type')}")
        except requests.RequestException as e:
            print(f"image {i} attempt {attempt + 1}: {e.__class__.__name__}")
        time.sleep(8 * (attempt + 1))
    else:
        print(f"image {i} failed; this scene will use cartoon props")
print(f"{ok}/{len(story['scenes'])} scene images ready")
