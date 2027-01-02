// One-off (2027-01-02): find Kave's scheduled upload and, when a meta file exists, update its metadata.
// Never re-uploads or deletes. Never touches WkFxupiW_rY.
import fs from "node:fs";
const fail = (s) => { console.error("::error::" + s); process.exit(1); };
const { YOUTUBE_CLIENT_ID: id, YOUTUBE_CLIENT_SECRET: secret, YOUTUBE_REFRESH_TOKEN: refresh } = process.env;
if (!id || !secret || !refresh) fail("YouTube secrets missing");
const t = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: "refresh_token" }) });
const tj = await t.json(); const tok = tj.access_token; if (!tok) fail("token refresh failed: " + JSON.stringify(tj).slice(0, 200));
const H = { Authorization: `Bearer ${tok}`, "Content-Type": "application/json; charset=UTF-8" };
const api = async (path, opt = {}) => { const r = await fetch("https://www.googleapis.com/youtube/v3/" + path, { headers: H, ...opt });
  const j = await r.json(); if (!r.ok) { if (JSON.stringify(j).includes("quota")) fail("QUOTA: " + JSON.stringify(j).slice(0, 300)); fail(path + " -> " + JSON.stringify(j).slice(0, 500)); } return j; };
fs.mkdirSync("out", { recursive: true });
const META = "content/youtube/meta/scheduled-2027-01-02.json";
const PROTECTED = "WkFxupiW_rY";
if (!fs.existsSync(META)) {
  const ch = await api("channels?part=contentDetails,snippet&mine=true");
  const c = ch.items?.[0]; console.log("channel:", c?.id, c?.snippet?.title);
  const up = c.contentDetails.relatedPlaylists.uploads;
  const pl = await api(`playlistItems?part=contentDetails&playlistId=${up}&maxResults=30`);
  const ids = pl.items.map((i) => i.contentDetails.videoId);
  const vs = await api(`videos?part=snippet,status,contentDetails,fileDetails,processingDetails&id=${ids.join(",")}`);
  const rows = vs.items.map((v) => ({ id: v.id, title: v.snippet.title, publishedAt: v.snippet.publishedAt,
    privacy: v.status.privacyStatus, publishAt: v.status.publishAt || null, upload: v.status.uploadStatus,
    duration: v.contentDetails.duration, categoryId: v.snippet.categoryId, lang: v.snippet.defaultLanguage,
    audioLang: v.snippet.defaultAudioLanguage, madeForKids: v.status.madeForKids, selfDeclaredMadeForKids: v.status.selfDeclaredMadeForKids,
    synthetic: v.status.containsSyntheticMedia, license: v.status.license, embeddable: v.status.embeddable,
    fileName: v.fileDetails?.fileName, processing: v.processingDetails?.processingStatus,
    tags: v.snippet.tags || [], description: v.snippet.description }));
  fs.writeFileSync("out/uploads.json", JSON.stringify(rows, null, 2));
  for (const r of rows) console.log(JSON.stringify({ ...r, description: r.description.slice(0, 600) }));
  const target = process.env.PROBE_ID;
  if (target && target !== PROTECTED) {
    const v = vs.items.find((x) => x.id === target); console.log("THUMBS:", JSON.stringify(v?.snippet?.thumbnails));
    const caps = await api(`captions?part=snippet&videoId=${target}`);
    console.log("CAPTIONS:", JSON.stringify(caps.items?.map((c) => ({ id: c.id, ...c.snippet }))));
    for (const c of caps.items || []) {
      const r = await fetch(`https://www.googleapis.com/youtube/v3/captions/${c.id}?tfmt=srt`, { headers: H });
      const txt = await r.text(); console.log("CAPTION", c.id, r.status); console.log(txt.slice(0, 6000));
      fs.writeFileSync(`out/cap-${c.id}.srt`, txt);
    }
  }
} else {
  const m = JSON.parse(fs.readFileSync(META, "utf8"));
  if (m.videoId === PROTECTED) fail("refusing protected video");
  if (process.env.VERIFY_ONLY === "1") {
    const a = await api(`videos?part=snippet,status,contentDetails&id=${m.videoId}`);
    console.log("VERIFY:", JSON.stringify(a.items[0])); fs.writeFileSync("out/verify.json", JSON.stringify(a.items[0], null, 2)); process.exit(0);
  }
  const g = await api(`videos?part=snippet,status&id=${m.videoId}`);
  const v = g.items?.[0]; if (!v) fail("video not found");
  console.log("OLD:", JSON.stringify({ snippet: v.snippet, status: v.status }));
  const snippet = { title: m.title.slice(0, 100), description: m.description.slice(0, 4900), categoryId: m.categoryId,
    tags: m.tags.slice(0, 30), defaultLanguage: "fa", defaultAudioLanguage: v.snippet.defaultAudioLanguage || "fa" };
  const now = Date.now();
  const status = { privacyStatus: v.status.privacyStatus, selfDeclaredMadeForKids: false,
    embeddable: v.status.embeddable ?? true, license: v.status.license || "youtube", publicStatsViewable: v.status.publicStatsViewable ?? true };
  if (typeof m.containsSyntheticMedia === "boolean") status.containsSyntheticMedia = m.containsSyntheticMedia;
  if (v.status.publishAt && Date.parse(v.status.publishAt) > now + 60000) { status.privacyStatus = "private"; status.publishAt = v.status.publishAt; console.log("keeping publishAt", v.status.publishAt); }
  else if (v.status.privacyStatus !== "public") { status.privacyStatus = "public"; console.log("publishing now"); }
  const r = await api("videos?part=snippet,status", { method: "PUT", body: JSON.stringify({ id: m.videoId, snippet, status }) });
  console.log("PUT RESPONSE:", JSON.stringify(r));
  const after = await api(`videos?part=snippet,status,contentDetails&id=${m.videoId}`);
  fs.writeFileSync("out/after.json", JSON.stringify(after.items[0], null, 2));
  console.log("AFTER:", JSON.stringify(after.items[0]));
}
