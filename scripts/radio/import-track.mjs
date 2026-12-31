// Add one studio-owned track to the Radio Nava 24/7 rotation through the admin API.
//   TRACK_FILE=content/radio/tracks/<id>.json  (metadata; "audio" = path of the MP3)
//   RADIO_ADMIN_PASSWORD (secret)  RADIO_SITE_URL (default https://studionava.ir)  DRY_RUN=true to only check
// Steps: POST /api/radio/admin/login -> POST /api/radio/admin/tracks/import -> verify the track is in
// /api/radio/tracks and its audio URL answers 200 with the same byte size. Writes content/radio/tracks/log/<id>.json.
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SITE = (process.env.RADIO_SITE_URL || "https://studionava.ir").replace(/\/+$/, "");
const DRY = String(process.env.DRY_RUN || "").toLowerCase() === "true";
const UA = "NavaRadioBot/1.0 (+https://studionava.ir)";
const fail = (m) => { console.error(`::error::${m}`); process.exit(1); };
const log = (...a) => console.log("[track]", ...a);

const file = (process.env.TRACK_FILE || "").trim();
if (!file || !fs.existsSync(path.join(ROOT, file))) fail(`TRACK_FILE not found: ${file}`);
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
const audioPath = path.join(ROOT, meta.audio);
if (!fs.existsSync(audioPath)) fail(`Audio not found: ${meta.audio}`);
const bytes = fs.readFileSync(audioPath);
log(`${meta.id}: ${meta.title} — ${bytes.length} bytes, ${meta.durationSeconds}s`);
const logFile = path.join(ROOT, "content/radio/tracks/log", `${meta.id}.json`);
if (fs.existsSync(logFile) && !DRY) { log("already imported; nothing to do."); process.exit(0); }

async function api(method, p, { token, body } = {}) {
  const res = await fetch(`${SITE}${p}`, {
    method,
    headers: { "User-Agent": UA, "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(120000),
  });
  const text = await res.text();
  let json = {};
  try { json = JSON.parse(text); } catch {}
  if (!res.ok) throw new Error(`${method} ${p} -> HTTP ${res.status} ${text.slice(0, 300)}`);
  return json;
}

// The import endpoint must be deployed: an unauthenticated POST answers 401 there (unknown paths answer 404/405).
const probe = await fetch(`${SITE}/api/radio/admin/tracks/import`, { method: "POST", headers: { "User-Agent": UA }, body: "{}" });
if (probe.status !== 401) fail(`(probe HTTP ${probe.status}) /api/radio/admin/tracks/import is not deployed yet (merge and deploy the worker first). Nothing was published.`);
if (DRY) { log("dry run: endpoint present, metadata and audio OK."); process.exit(0); }
if (!(process.env.RADIO_ADMIN_PASSWORD || "").trim()) fail("RADIO_ADMIN_PASSWORD secret is missing.");

const { token } = await api("POST", "/api/radio/admin/login", { body: { password: process.env.RADIO_ADMIN_PASSWORD.trim() } });
if (!token) fail("Admin login returned no token.");
const out = await api("POST", "/api/radio/admin/tracks/import", {
  token,
  body: {
    id: meta.id, title: meta.title, performerName: meta.performerName, author: meta.author,
    farsiCategory: meta.farsiCategory, category: meta.category, description: meta.description,
    lyrics: meta.lyrics, durationSeconds: meta.durationSeconds, mimeType: "audio/mpeg",
    status: "approved", audioBase64: bytes.toString("base64"),
  },
});
log("imported:", JSON.stringify(out));

// Verify live (list is edge-cached briefly, so retry).
let listed = false;
for (let i = 0; i < 10 && !listed; i++) {
  const r = await fetch(`${SITE}/api/radio/tracks?v=${Date.now()}`, { headers: { "User-Agent": UA } });
  const j = await r.json().catch(() => ({}));
  listed = (j.tracks || []).some((t) => t.id === meta.id);
  if (!listed) await new Promise((r) => setTimeout(r, 15000));
}
const a = await fetch(`${SITE}/api/radio/audio/${meta.id}`, { headers: { "User-Agent": UA } });
const got = a.ok ? (await a.arrayBuffer()).byteLength : 0;
log(`listed=${listed} audio=${a.status} ${a.headers.get("content-type")} ${got} bytes`);
if (!a.ok || got !== bytes.length) fail(`Audio check failed: HTTP ${a.status}, ${got} of ${bytes.length} bytes.`);
fs.mkdirSync(path.dirname(logFile), { recursive: true });
fs.writeFileSync(logFile, JSON.stringify({ id: meta.id, importedAt: new Date().toISOString(), listed, audioStatus: a.status, byteSize: got, stationUrl: `${SITE}/?station=${meta.id}` }, null, 2));
if (!listed) log("::warning::audio is live but the track is not in /api/radio/tracks yet (cache); check again in a few minutes.");
