// One-off: create (or reuse) the public playlist «تمرین صدا | دکتر صداساز» and fill it
// with exactly these Shorts, in order. Never modifies the videos themselves.
import fs from "node:fs";
import { fail, getToken, yt, addToPlaylist, playlistVideoIds } from "./yt-auth.mjs";
const TITLE = "تمرین صدا | دکتر صداساز";
const DESCRIPTION = "هر روز یک تمرین ۳۰ ثانیه‌ای صدا با دکتر صداساز: تنفس، گرم‌کردن و شناخت شخصیت صدایت.\nتمرین‌های بیشتر، ضبط و امتیاز صدا: https://studionava.ir";
const VIDEOS = ["Rp3DZMaOzGA", "N4ttzTyIe50", "0AMwpOid2fA"]; // تنفس ۴-۴-۸، لب‌لرزه، کارت شخصیت صدا
const token = await getToken();
let playlist = null, page = "";
// Run 1 created the playlist, then hit a transient 404; pin its id so a lagging list cannot cause a duplicate.
if (process.env.PLAYLIST_ID) {
  const j = await yt(token, "GET", `playlists?part=snippet,status&id=${process.env.PLAYLIST_ID}`);
  playlist = j.items?.[0] || null;
  if (!playlist) console.warn(`::warning::PLAYLIST_ID ${process.env.PLAYLIST_ID} not returned, searching by title`);
}
if (!playlist) do {
  const j = await yt(token, "GET", `playlists?part=snippet,status&mine=true&maxResults=50${page ? "&pageToken=" + page : ""}`);
  playlist = (j.items || []).find((p) => p.snippet.title.trim() === TITLE) || null;
  page = playlist ? "" : j.nextPageToken || "";
} while (page);
if (playlist) console.log(`reusing existing playlist ${playlist.id} (${playlist.status?.privacyStatus})`);
else {
  playlist = await yt(token, "POST", "playlists?part=snippet,status", {
    snippet: { title: TITLE, description: DESCRIPTION, defaultLanguage: "fa" }, status: { privacyStatus: "public" } });
  console.log(`created playlist ${playlist.id}`);
}
const existing = await playlistVideoIds(token, playlist.id);
const extra = existing.filter((v) => !VIDEOS.includes(v));
if (extra.length) console.warn(`::warning::playlist already holds other videos, left untouched: ${extra.join(",")}`);
for (let i = 0; i < VIDEOS.length; i++) await addToPlaylist(token, playlist.id, VIDEOS[i], extra.length ? undefined : i);
const order = await playlistVideoIds(token, playlist.id);
const check = await yt(token, "GET", `playlists?part=snippet,status,contentDetails&id=${playlist.id}`);
const p = check.items?.[0];
console.log("PLAYLIST_ID", playlist.id);
console.log("PLAYLIST_URL", `https://www.youtube.com/playlist?list=${playlist.id}`);
console.log("PRIVACY", p?.status?.privacyStatus, "| CHANNEL", p?.snippet?.channelId, "| COUNT", p?.contentDetails?.itemCount);
console.log("ORDER", order.join(","));
fs.mkdirSync("content/youtube/log", { recursive: true });
fs.writeFileSync("content/youtube/log/playlist-tamrin-seda.json", JSON.stringify({ title: TITLE, playlistId: playlist.id,
  url: `https://www.youtube.com/playlist?list=${playlist.id}`, privacy: p?.status?.privacyStatus, order, at: new Date().toISOString() }, null, 2));
if (order.slice(0, 3).join() !== VIDEOS.join() && !extra.length) fail("order mismatch: " + order.join(","));
