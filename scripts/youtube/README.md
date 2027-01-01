# Daily YouTube publishing for Nava

Every day at 19:00 Tehran, a GitHub Action reads `content/youtube/<date>.json`, builds the video, and uploads it to YouTube as private with a publish time of 21:00 Tehran.

## Checks before every upload (the video is not published if any fails)
- `checks.original` and `checks.musicFromNavaArchive` must be true, and `approved` must be true.
- The narration must not repeat more than 15% of the phrases in any other package.
- Every line in `poems` must match the poem's text on Ganjoor exactly.
- A Short must be 3 minutes or less.

## Fixed characters
`content/youtube/characters.json`: each character's name, role, fixed Gemini voice, color, and speaking style. The visuals use the same backdrop, the Nava logo, and an end card for studionava.ir in every video.

## Secrets (Settings → Secrets and variables → Actions)
- `GEMINI_API_KEY`
- `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN` (an OAuth client in Google Cloud with YouTube Data API v3 turned on, and a refresh token with the `youtube.upload` and `youtube.force-ssl` scopes)

Note: Google keeps every video uploaded from an unverified API project private. For videos to go public on schedule, the project has to pass YouTube's API audit.

## Manual run
Actions → "YouTube daily" → Run workflow: pick a date, and turn on dry_run to only build and check (the video is kept as an artifact for 7 days).

## Playlists
- `add-to-playlist.mjs <playlistId> <videoId>` — append a video to a playlist (skips if already there, ~50 quota units). Shared auth in `yt-auth.mjs`.
- `series-tamrin-seda.mjs` — one-off that created the «تمرین صدا | دکتر صداساز» playlist (branch publish/yt-series-tamrin-seda).
