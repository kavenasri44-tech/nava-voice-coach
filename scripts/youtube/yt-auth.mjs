// Shared YouTube OAuth helper (same refresh-token pattern as upload-musicvideo.mjs).
export const fail = (s) => { console.error("::error::" + s); process.exit(1); };
export async function getToken() {
  const { YOUTUBE_CLIENT_ID: id, YOUTUBE_CLIENT_SECRET: secret, YOUTUBE_REFRESH_TOKEN: refresh } = process.env;
  if (!id || !secret || !refresh) fail("YouTube secrets missing");
  const t = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: "refresh_token" }) });
  const tj = await t.json(); if (!t.ok || !tj.access_token) fail("token refresh failed: " + (tj.error_description || tj.error));
  return tj.access_token;
}
// Calls the Data API; stops hard on quota errors (no workaround, by design).
export async function yt(token, method, path, body, { soft404 = false } = {}) {
  const r = await fetch("https://www.googleapis.com/youtube/v3/" + path, { method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8" },
    body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (soft404 && r.status === 404) return null;
    const reason = j?.error?.errors?.[0]?.reason || "";
    if (/quota/i.test(reason) || /quota/i.test(j?.error?.message || "")) fail(`QUOTA: ${reason} ${j?.error?.message} — stopping, no workaround`);
    fail(`${method} ${path.split("?")[0]} failed (${r.status}): ${JSON.stringify(j).slice(0, 600)}`);
  }
  return j;
}
export async function playlistVideoIds(token, playlistId) {
  const ids = []; let page = "";
  do {
    const url = `playlistItems?part=snippet&maxResults=50&playlistId=${playlistId}${page ? "&pageToken=" + page : ""}`;
    // A just-created playlist can answer 404 for a short while; wait and retry (max ~60 s).
    let j = null;
    for (let i = 0; i < 6 && !j; i++) {
      j = await yt(token, "GET", url, null, { soft404: true });
      if (!j) { console.log(`playlist ${playlistId} not visible yet, retry ${i + 1}/6`); await new Promise((r) => setTimeout(r, 10000)); }
    }
    if (!j) fail(`playlist ${playlistId} still not found after retries`);
    for (const it of j.items || []) ids.push(it.snippet.resourceId.videoId);
    page = j.nextPageToken || "";
  } while (page);
  return ids;
}
// Appends videoId to playlistId (at `position` if given). Skips if already there.
export async function addToPlaylist(token, playlistId, videoId, position) {
  const have = await playlistVideoIds(token, playlistId);
  if (have.includes(videoId)) { console.log(`skip ${videoId}: already in ${playlistId}`); return false; }
  const snippet = { playlistId, resourceId: { kind: "youtube#video", videoId } };
  if (Number.isInteger(position)) snippet.position = position;
  const j = await yt(token, "POST", "playlistItems?part=snippet", { snippet });
  console.log(`added ${videoId} to ${playlistId} at position ${j.snippet?.position}`);
  return true;
}
