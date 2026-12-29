// Publishes the day's Nava video to Instagram as a Reel (Instagram Graph API).
// The video is the one the YouTube job rendered and pushed to the "media" branch.
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const log = (m) => console.log(`[instagram] ${m}`);
const fail = (m) => {
  console.error(`::error::${m}`);
  process.exit(1);
};

const tehranToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const date = process.env.PACKAGE_DATE || tehranToday();
const DRY = String(process.env.DRY_RUN || "").toLowerCase() === "true";
const { IG_USER_ID, IG_ACCESS_TOKEN, GITHUB_REPOSITORY } = process.env;

const pkgFile = path.join(ROOT, "content/youtube", `${date}.json`);
const logFile = path.join(ROOT, "content/instagram/log", `${date}.json`);
if (!fs.existsSync(pkgFile)) {
  console.warn(`::warning::No package for ${date}. Nothing posted.`);
  process.exit(0);
}
if (fs.existsSync(logFile) && !DRY) {
  log(`${date} already posted, skipping`);
  process.exit(0);
}
if (!IG_USER_ID || !IG_ACCESS_TOKEN) fail("IG_USER_ID / IG_ACCESS_TOKEN secrets are missing.");

const pkg = JSON.parse(fs.readFileSync(pkgFile, "utf8"));
const videoUrl = `https://raw.githubusercontent.com/${GITHUB_REPOSITORY}/media/youtube/${date}.mp4`;
const head = await fetch(videoUrl, { method: "HEAD" });
if (!head.ok) fail(`Rendered video not found at ${videoUrl} (HTTP ${head.status}). Did the YouTube job run?`);

const tags = (pkg.tags || []).filter((t) => t !== "shorts").map((t) => `#${t.replace(/\s+/g, "_")}`);
const caption = (
  pkg.instagramCaption ||
  [
    pkg.title.replace(/\s*#shorts/gi, "").replace(/\s*\|.*$/, ""),
    "",
    String(pkg.description || "").split("\n")[0],
    "",
    "🎙️ صدایتان را در استودیو هوشمند نوا ضبط کنید و نمره بگیرید: studionava.ir (لینک در بیو)",
    "📻 رادیو ۲۴ ساعته نوا · تلگرام: @studonava",
    "",
    [...tags, "#استودیو_نوا", "#رادیو_نوا"].join(" "),
  ].join("\n")
).slice(0, 2200);

// Instagram-login tokens start with "IG"; Facebook-login tokens use graph.facebook.com.
const API = process.env.IG_API || (IG_ACCESS_TOKEN.startsWith("IG") ? "https://graph.instagram.com/v21.0" : "https://graph.facebook.com/v21.0");
async function call(method, p, params = {}) {
  const url = new URL(`${API}/${p}`);
  const body = new URLSearchParams({ ...params, access_token: IG_ACCESS_TOKEN });
  const res = method === "GET" ? await fetch(`${url}?${body}`) : await fetch(url, { method, body });
  const data = await res.json();
  if (!res.ok || data.error) fail(`Instagram ${p}: ${data.error?.message || res.status}`);
  return data;
}

if (DRY) {
  const me = await call("GET", IG_USER_ID, { fields: "id,username" });
  log(`dry run: token works for @${me.username}; video ${videoUrl}`);
  log(`caption:\n${caption}`);
  process.exit(0);
}

const container = await call("POST", `${IG_USER_ID}/media`, {
  media_type: "REELS",
  video_url: videoUrl,
  caption,
  share_to_feed: "true",
});
log(`container ${container.id} created, waiting for Instagram to process the video`);
for (let i = 0; ; i++) {
  const st = await call("GET", container.id, { fields: "status_code,status" });
  if (st.status_code === "FINISHED") break;
  if (st.status_code === "ERROR" || st.status_code === "EXPIRED") fail(`Instagram could not process the video: ${st.status}`);
  if (i > 60) fail("Instagram processing took longer than 10 minutes.");
  await new Promise((r) => setTimeout(r, 10000));
}
const pub = await call("POST", `${IG_USER_ID}/media_publish`, { creation_id: container.id });
const info = await call("GET", pub.id, { fields: "permalink" });
log(`published ${info.permalink}`);
fs.writeFileSync(logFile, JSON.stringify({ date, mediaId: pub.id, permalink: info.permalink, postedAt: new Date().toISOString() }, null, 2) + "\n");
