// One-off: update title/description/tags of an existing video, keeping its category,
// privacy and the owner's original hashtags/description (appended at the end).
import fs from "node:fs";
const file = process.env.META_FILE;
const m = JSON.parse(fs.readFileSync(file, "utf8"));
const fail = (s) => { console.error("::error::" + s); process.exit(1); };
const { YOUTUBE_CLIENT_ID: id, YOUTUBE_CLIENT_SECRET: secret, YOUTUBE_REFRESH_TOKEN: refresh } = process.env;
if (!id || !secret || !refresh) fail("YouTube secrets missing");
const t = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: "refresh_token" }) });
const tok = (await t.json()).access_token; if (!tok) fail("token refresh failed");
const H = { Authorization: `Bearer ${tok}`, "Content-Type": "application/json; charset=UTF-8" };
const g = await (await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,status&id=${m.videoId}`, { headers: H })).json();
const v = g.items?.[0]; if (!v) fail("video not found for this channel: " + JSON.stringify(g).slice(0, 300));
const old = v.snippet;
fs.mkdirSync("content/youtube/meta/backup", { recursive: true });
console.log("OLD title:", old.title); console.log("OLD description:\n" + old.description);
const origDesc = (old.description || "").trim();
let desc = m.descriptionHead + origDesc;
if (desc.length > 4900) desc = desc.slice(0, 4900);
const snippet = { title: m.title.slice(0, 100), description: desc, categoryId: old.categoryId || "10",
  tags: [...new Set([...(old.tags || []), ...m.tags])].slice(0, 30),
  defaultLanguage: "fa", defaultAudioLanguage: old.defaultAudioLanguage || "fa" };
const u = await fetch("https://www.googleapis.com/youtube/v3/videos?part=snippet", { method: "PUT", headers: H,
  body: JSON.stringify({ id: m.videoId, snippet }) });
const r = await u.json(); if (!u.ok) fail("update failed: " + JSON.stringify(r).slice(0, 500));
console.log("NEW title:", r.snippet.title); console.log("privacy unchanged:", v.status.privacyStatus);
