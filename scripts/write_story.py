"""Write the next mythology story JSON with Gemini when the queue runs low.
Usage: python scripts/write_story.py [--min-queue 6]
Needs GEMINI_API_KEY. Skips quietly if the key is missing or the queue is full.
"""
import json, os, pathlib, re, sys
from typing import List, Literal, Optional
from pydantic import BaseModel

ROOT = pathlib.Path(__file__).resolve().parent.parent
STORIES, POSTED = ROOT / "stories", ROOT / "posted.json"
PROP_TYPES = ["wolf", "god", "serpent", "sun", "moon", "mountain", "chain", "ribbon", "hand", "cat", "fish", "tree", "ship", "fire",
              "sword", "eye", "wave", "bird", "lightning", "egg", "turtle", "hammer", "palace", "scroll", "heart", "skull", "monkey",
              "dragon", "bull", "boulder", "pot", "rope"]

class Prop(BaseModel):
    type: Literal[tuple(PROP_TYPES)]  # type: ignore
    x: int; y: int; s: float
    in_: Literal["pop", "drop", "left", "right", "rise", "fade", "grow"]
    loop: Optional[Literal["bob", "breathe", "shake", "spin", "pulse", "sway", "tug"]] = None
    delay: Optional[float] = None
    body: Optional[str] = None
    helmet: Optional[bool] = None
    crown: Optional[bool] = None
    glow: Optional[bool] = None

class Scene(BaseModel):
    text: str
    image: str
    bg: Literal["night", "dawn", "fire", "sea", "storm", "space", "forest", "gold", "desert", "under"]
    camera: Optional[Literal["zoomIn", "zoomOut", "panLeft", "panRight"]] = None
    particles: Optional[Literal["snow", "embers", "stars", "rain", "sparkle", "bubbles"]] = None
    fx: List[Literal["shake", "flash"]] = []
    props: List[Prop]

class YT(BaseModel):
    title: str; description: str; tags: List[str]

class Story(BaseModel):
    slug: str; culture: str; hook: str; accent: str
    characters: str
    youtube: YT
    scenes: List[Scene]

def main():
    min_q = int(sys.argv[sys.argv.index("--min-queue") + 1]) if "--min-queue" in sys.argv else 6
    posted = set(json.loads(POSTED.read_text())) if POSTED.exists() else set()
    files = sorted(STORIES.glob("*.json"))
    queue = [f for f in files if f.stem not in posted]
    if len(queue) >= min_q:
        print(f"Queue has {len(queue)} stories, nothing to write"); return
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        print(f"Queue low ({len(queue)}) but GEMINI_API_KEY is not set; add stories by hand"); return
    import requests
    done = [json.loads(f.read_text()) for f in files]
    used = "\n".join(f"- {d['culture']}: {d['hook']}" for d in done)
    cultures = {}
    for d in done[-6:]: cultures[d["culture"]] = cultures.get(d["culture"], 0) + 1
    example = (STORIES / files[0].name).read_text()
    prompt = f"""Write one YouTube Short script retelling a real myth or legend, as JSON.

Rules:
- A genuine, sourced story from world mythology. Name the source text in the description. No invented lore.
- Pick a culture NOT used in the last few videos ({', '.join(cultures) or 'none'}). Rotate widely: Greek, Norse, Egyptian, Hindu, Japanese, Chinese, Celtic, Aztec, Maya, Mesopotamian, Yoruba, Polynesian, Slavic, Inuit, Persian, Aboriginal Australian, Korean, Filipino, Inca and more.
- 6 or 7 scenes, 105 to 125 words of narration in total, so the video stays under 55 seconds.
- Scene 1 is a scroll-stopping hook that states the strangest fact of the story. The last scene ends with a twist or "that's why..." payoff, then "Follow for one legend a day."
- Plain spoken English, short sentences, no emojis in narration.
- Props are cartoon stand-ins: choose the closest from the allowed list and use body colors to distinguish characters. Coordinates are in a 1080x1920 frame; keep props between y=350 and y=1350 so captions at the bottom stay clear. Scale s from 0.5 to 1.6. Stagger props with delay (seconds) to match when the narration mentions them.
- hook: 3 to 6 words in capitals, shown on screen in scene 1.
- youtube.title: under 90 characters, curiosity-driven, ends with "#shorts #mythology". description: 2 to 3 sentences, the source, then "Animated with AI-assisted tools." and hashtags.
- accent: a hex color that fits the culture.
- characters: one or two sentences describing each main character's fixed look (age, hair, clothing, colors), reused in every image prompt so they stay consistent.
- Each scene's image: a one-sentence prompt for a painted illustration of that moment, naming characters by their look, with no text in the image.

Stories already made (do not repeat):
{used}

Here is a finished example for the format and tone (its keys differ slightly from the schema; follow the schema):
{example}"""
    prompt += "\n\nReturn ONLY one JSON object with keys: slug, culture, hook, accent, characters, youtube{title,description,tags[]}, scenes[{text,image,bg,camera,particles,fx[],props[{type,x,y,s,in,loop,delay,body}]}]. Use the key \"in\" for the prop entrance."
    model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
    s = None
    for attempt in range(3):
        r = requests.post(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                          headers={"x-goog-api-key": key}, timeout=300,
                          json={"contents": [{"parts": [{"text": prompt}]}],
                                "generationConfig": {"responseMimeType": "application/json", "temperature": 0.9}})
        if r.status_code != 200:
            print("Gemini error", r.status_code, r.text[:300]); continue
        try:
            raw = r.json()["candidates"][0]["content"]["parts"][0]["text"]
            d = json.loads(raw)
            for sc in d.get("scenes", []):
                for pr in sc.get("props", []):
                    if "in" in pr: pr["in_"] = pr.pop("in")
            s = Story.model_validate(d); break
        except Exception as e:
            print("Bad story JSON, retrying:", str(e)[:200])
    if s is None:
        print("Gemini gave no valid story; skipping this run"); return
    n = max([int(f.stem[:3]) for f in files if f.stem[:3].isdigit()] + [0]) + 1
    sid = f"{n:03d}-{re.sub(r'[^a-z0-9]+', '-', s.slug.lower()).strip('-')}"
    out = {"id": sid, "culture": s.culture, "hook": s.hook, "characters": s.characters, "voice": "en-GB-RyanNeural", "palette": {"accent": s.accent},
           "youtube": s.youtube.model_dump(),
           "scenes": [{**sc.model_dump(exclude_none=True, exclude={"props"}),
                       "props": [{("in" if k == "in_" else k): v for k, v in p.model_dump(exclude_none=True).items()} for p in sc.props]}
                      for sc in s.scenes]}
    (STORIES / f"{sid}.json").write_text(json.dumps(out, indent=2, ensure_ascii=False))
    print("Wrote", sid)

main()
