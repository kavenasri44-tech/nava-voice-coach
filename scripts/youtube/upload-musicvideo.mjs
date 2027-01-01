// One-off: upload a rendered music video (no narration) as private with publishAt.
// META_FILE=content/youtube/musicvideo/<key>/meta.json, run from that folder's parent repo root.
// Skips if content/youtube/log/<key>.json already records an upload (no double uploads).
import fs from "node:fs";
import path from "node:path";
const fail = (s) => { console.error("::error::" + s); process.exit(1); };
const metaFile = process.env.META_FILE;
const m = JSON.parse(fs.readFileSync(metaFile, "utf8"));
const dir = path.dirname(metaFile);
const file = path.join(dir, m.file);
const logFile = `content/youtube/log/${m.key}.json`;
if (fs.existsSync(logFile)) { console.log(`already uploaded: ${fs.readFileSync(logFile, "utf8")}`); process.exit(0); }
if (process.env.DRY_RUN === "true") { console.log("dry run: not uploading"); process.exit(0); }
const { YOUTUBE_CLIENT_ID: id, YOUTUBE_CLIENT_SECRET: secret, YOUTUBE_REFRESH_TOKEN: refresh } = process.env;
if (!id || !secret || !refresh) fail("YouTube secrets missing");
const t = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: "refresh_token" }) });
const tj = await t.json(); if (!t.ok || !tj.access_token) fail("token refresh failed: " + (tj.error_description || tj.error));
const token = tj.access_token;
const publishAt = new Date(m.publishAt).toISOString();
if (Date.parse(publishAt) < Date.now() + 15 * 60 * 1000) fail(`publishAt ${publishAt} is too close or in the past`);
const meta = {
  snippet: { title: m.title.slice(0, 100), description: m.description.slice(0, 4900), tags: m.tags,
    categoryId: m.categoryId || "10", defaultLanguage: "fa", defaultAudioLanguage: "fa" },
  status: { privacyStatus: "private", publishAt, selfDeclaredMadeForKids: false,
    containsSyntheticMedia: !!m.containsSyntheticMedia },
};
const size = fs.statSync(file).size;
console.log(`uploading ${file} (${(size / 1e6).toFixed(1)} MB), publishAt ${publishAt}`);
const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8",
    "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": String(size) },
  body: JSON.stringify(meta),
});
if (!init.ok) fail(`YouTube upload init failed (${init.status}): ${await init.text()}`);
const put = await fetch(init.headers.get("location"), { method: "PUT",
  headers: { "Content-Type": "video/mp4", "Content-Length": String(size) }, body: fs.readFileSync(file) });
const video = await put.json();
if (!put.ok) fail(`YouTube upload failed (${put.status}): ${JSON.stringify(video).slice(0, 800)}`);
fs.mkdirSync("content/youtube/log", { recursive: true });
fs.writeFileSync(logFile, JSON.stringify({ key: m.key, videoId: video.id, publishAtRequested: publishAt,
  returnedStatus: video.status, uploadedAt: new Date().toISOString() }, null, 2));
console.log(`uploaded https://youtu.be/${video.id}`);
// Confirm what YouTube actually stored.
const g = await (await fetch(`https://www.googleapis.com/youtube/v3/videos?part=status,snippet,contentDetails&id=${video.id}`,
  { headers: { Authorization: `Bearer ${token}` } })).json();
const v = g.items?.[0];
console.log("STATUS", JSON.stringify(v?.status));
console.log("TITLE", v?.snippet?.title, "| DURATION", v?.contentDetails?.duration, "| CHANNEL", v?.snippet?.channelId);
if (v?.status?.privacyStatus === "private" && !v?.status?.publishAt) {
  console.warn("::warning::YouTube kept the video private without publishAt (API audit lock?). Not working around it.");
}
