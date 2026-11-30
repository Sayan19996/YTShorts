# Posting setup

The workflow needs one of two posting routes. Add secrets in **GitHub > YTShorts > Settings > Secrets and variables > Actions**.

## Route 0: free Zapier plan (default, no secret needed)
Webhooks are a paid Zapier feature, so by default each real post creates a GitHub Release named `yt-<id>`
(title = YouTube title, notes = description, the MP4 attached). One free two-step Zap posts it:
1. Trigger: **GitHub → New Release**, repo `Sayan19996/YTShorts`.
2. Action: **YouTube → Upload Video**: Title = release Name, Description = release Body,
   Video = the release asset's download URL, Privacy = Public, Made for kids = No.
Dry runs and previews only update the existing `renders` / `preview` pre-releases, so they never post.
Zapier's free plan checks every 15 minutes, so a video goes live up to 15 minutes after the workflow.

## Route A: Zapier (recommended, videos can go public right away)

Zapier's YouTube app is verified by Google, so its uploads are not locked to private.
Needs a Zapier plan that includes Webhooks by Zapier.

1. In Zapier, create a Zap: **Webhooks by Zapier > Catch Hook**, copy the hook URL.
2. Action: **YouTube > Upload Video**, sign in with the channel's Google account and pick the channel.
   Map: Video File = `video_url`, Title = `title`, Description = `description`, Tags = `tags`,
   Privacy = `privacy`, Made for kids = No.
3. Add the secret `ZAPIER_HOOK_URL`.
4. In YouTube Studio, mark these uploads as altered/synthetic content if the Zap step has no field for it.

## Route B: YouTube Data API directly

1. Google Cloud console: create a project, enable **YouTube Data API v3**, create an OAuth client of type **Desktop app**, download the JSON.
2. On your computer: `pip install google-auth-oauthlib && python scripts/get_refresh_token.py client_secret.json`, sign in with the channel's account.
3. Add secrets `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`.
4. **Catch:** Google locks every upload from an unverified project to **private** until the project passes the
   YouTube API compliance audit. Until then, use Route A or publish manually in YouTube Studio.
   If the OAuth consent screen is left in "Testing", the refresh token expires after 7 days; set it to "In production".

This route sets `containsSyntheticMedia: true` (YouTube's AI disclosure) on each upload.

## Realistic painted scenes (free)

Each scene is painted by a free image model. Without any key, the workflow uses Pollinations' anonymous tier,
which is heavily rate limited (expect several scenes to fail and reuse a neighbouring image).
For reliable images, add one of these:

- **Cloudflare Workers AI (recommended, free daily allowance):** create a free Cloudflare account, copy your
  Account ID from the dashboard, and create an API token with the "Workers AI" template.
  Add secrets `CF_ACCOUNT_ID` and `CF_API_TOKEN`.
- **Pollinations:** sign in at https://auth.pollinations.ai for a free token, add secret `POLLINATIONS_TOKEN`.

## Optional: endless stories

Add `ANTHROPIC_API_KEY` and the workflow asks Claude for a new story whenever fewer than 6 are queued.
Without it, the 14 stories in `stories/` last one week at 2 per day, and the run fails with a warning when the queue is empty.

## Test without posting

Actions > **Post mythology Short** > Run workflow, leave **dry_run** ticked. It renders the next story with voiceover and
attaches the MP4 to a release so you can watch it, without posting.

Schedule: 09:00 and 19:00 IST (`cron` in `.github/workflows/post-shorts.yml`, written in UTC).
