# YTShorts: animated world-mythology Shorts

Each Short is a 1080x1920 HTML cartoon (SVG characters, animated captions, generated soundtrack and a neural voiceover),
rendered frame by frame with headless Chromium and ffmpeg. A GitHub Actions job posts two a day.

```
stories/          one JSON per Short: narration, scenes, props, YouTube title/description/tags
template/         short.html (renderer) + props.js (cartoon character library)
scripts/
  tts.py          narration per scene (Microsoft Edge neural voices, free, no key)
  render.mjs      story JSON -> out/<id>.mp4 (timing follows the narration)
  preview.mjs     contact sheet of every scene, for checking a story before it posts
  write_story.py  asks Claude for a new story when fewer than 6 are queued (optional)
  upload.py       posts to YouTube via Zapier webhook or the YouTube Data API
posted.json       ids already posted (the workflow appends to it)
.github/workflows/post-shorts.yml   runs at 09:00 and 19:00 IST
```

Rendered MP4s are attached to a GitHub Release per Short (`short-<id>`), not committed, so the repo stays small.

## Run locally

```bash
npm install && npx playwright install chromium
pip install edge-tts
python scripts/tts.py stories/001-norse-fenrir.json      # optional, adds voiceover
node scripts/render.mjs stories/001-norse-fenrir.json     # -> out/001-norse-fenrir.mp4
```

Preview a story live in a browser: serve the repo (`npx serve .`) and open
`/template/short.html?story=../stories/001-norse-fenrir.json`.

## Add a story

Copy a file in `stories/`, keep the id prefix increasing, and check it with
`node scripts/preview.mjs stories/<file>.json sheet.jpg`. Prop types are listed in `template/props.js`.
Keep narration around 105 to 125 words so the video stays under 55 seconds.

Posting setup is in [SETUP.md](SETUP.md).
