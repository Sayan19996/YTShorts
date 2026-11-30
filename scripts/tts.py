"""Generate narration per scene with Microsoft Edge neural voices (free, no key).
Usage: python scripts/tts.py stories/001-norse-fenrir.json
Writes build/<id>/vo_<n>.mp3. Needs `pip install edge-tts` and internet access.
"""
import asyncio, json, pathlib, sys
import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent.parent

async def main(path):
    story = json.loads(pathlib.Path(path).read_text())
    out = ROOT / "build" / story["id"]
    out.mkdir(parents=True, exist_ok=True)
    voice = story.get("voice", "en-GB-RyanNeural")
    for i, sc in enumerate(story["scenes"]):
        text = sc.get("say", sc["text"])
        await edge_tts.Communicate(text, voice, rate=story.get("rate", "+8%"), pitch="-4Hz").save(str(out / f"vo_{i}.mp3"))
        print("voice", i, "ok")

asyncio.run(main(sys.argv[1]))
