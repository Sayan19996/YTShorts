"""Publish a rendered Short to YouTube.
Usage: python scripts/upload.py stories/001-x.json out/001-x.mp4 [--video-url URL]

Three routes, picked by which secrets exist:
  1. ZAPIER_HOOK_URL: POSTs {video_url, title, description, tags} to a Zapier "Catch Hook" Zap that runs
     "YouTube: Upload Video". Zapier's YouTube app is Google-verified, so videos can go public.
  2. YT_CLIENT_ID + YT_CLIENT_SECRET + YT_REFRESH_TOKEN: uploads with the YouTube Data API directly.
     Note: Google locks uploads from an unverified Cloud project to PRIVATE until the project passes
     YouTube's API audit. See SETUP.md.
  3. Neither (default, free Zapier plan): the "yt-<id>" release the workflow just made is picked up by a
     Zapier "GitHub: New Release" -> "YouTube: Upload Video" Zap.
"""
import json, os, sys, requests

story_path, video = sys.argv[1], sys.argv[2]
video_url = sys.argv[sys.argv.index("--video-url") + 1] if "--video-url" in sys.argv else None
story = json.load(open(story_path))
yt = story["youtube"]
privacy = os.environ.get("YT_PRIVACY", "public")

if os.environ.get("ZAPIER_HOOK_URL"):
    if not video_url: sys.exit("Zapier route needs --video-url (public link to the MP4)")
    r = requests.post(os.environ["ZAPIER_HOOK_URL"], json={
        "video_url": video_url, "title": yt["title"][:100], "description": yt["description"],
        "tags": ",".join(yt["tags"]), "privacy": privacy, "made_for_kids": False, "story_id": story["id"]}, timeout=60)
    r.raise_for_status(); print("Sent to Zapier:", r.status_code); sys.exit(0)

if not all(os.environ.get(k) for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN")):
    # route 3 (default, free): the workflow already created a "yt-<id>" GitHub Release, and the
    # Zapier "GitHub: New Release -> YouTube: Upload Video" Zap posts it within ~15 minutes.
    print("Posted via GitHub Release; the Zapier 'New Release' Zap uploads it to YouTube."); sys.exit(0)

tok = requests.post("https://oauth2.googleapis.com/token", data={
    "client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"],
    "refresh_token": os.environ["YT_REFRESH_TOKEN"], "grant_type": "refresh_token"}, timeout=30)
tok.raise_for_status()
auth = {"Authorization": "Bearer " + tok.json()["access_token"]}
meta = {"snippet": {"title": yt["title"][:100], "description": yt["description"], "tags": yt["tags"], "categoryId": "1"},
        "status": {"privacyStatus": privacy, "selfDeclaredMadeForKids": False, "containsSyntheticMedia": True}}
size = os.path.getsize(video)
init = requests.post("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
                     headers={**auth, "Content-Type": "application/json; charset=UTF-8",
                              "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)},
                     data=json.dumps(meta), timeout=60)
init.raise_for_status()
with open(video, "rb") as f:
    up = requests.put(init.headers["Location"], headers={**auth, "Content-Type": "video/mp4"}, data=f, timeout=600)
up.raise_for_status()
vid = up.json()["id"]
print("Uploaded: https://youtube.com/shorts/" + vid)
open(os.environ.get("GITHUB_OUTPUT", os.devnull), "a").write(f"youtube_id={vid}\n")
