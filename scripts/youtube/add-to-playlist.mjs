// Reusable: append one video to a playlist (no duplicates). Does not modify the video.
// Usage: node scripts/youtube/add-to-playlist.mjs <playlistId> <videoId>
// Needs YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET / YOUTUBE_REFRESH_TOKEN (GitHub Secrets). ~50 quota units.
import { fail, getToken, addToPlaylist, playlistVideoIds } from "./yt-auth.mjs";
const [playlistId, videoId] = process.argv.slice(2);
if (!playlistId || !videoId) fail("usage: add-to-playlist.mjs <playlistId> <videoId>");
const token = await getToken();
await addToPlaylist(token, playlistId, videoId);
console.log("PLAYLIST_ORDER", (await playlistVideoIds(token, playlistId)).join(","));
