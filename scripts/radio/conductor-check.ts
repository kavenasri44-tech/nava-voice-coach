// Check the daily conductor against the live library and a synthetic full library.
//   npx tsx scripts/radio/conductor-check.ts [YYYY-MM-DD]
// Fails when a fresh item breaks its window, a listener dominates «صدای شما», or the day has gaps.
import { buildDailyConductor, type ConductorTrackInput } from "../../shared/radioConductor.ts";

const SITE = process.env.RADIO_SITE_URL || "https://studionava.ir";
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const get = async (p: string) => (await fetch(`${SITE}${p}`, { headers: { "User-Agent": "NavaRadioBot/1.0" } })).json();

const ov = await get("/api/radio2/overview");
const tr = await get("/api/radio/tracks");
const episodes = (ov.episodes || []).map((e: any) => ({ ...e }));
const live: ConductorTrackInput[] = (tr.tracks || []).map((t: any) => ({ ...t, userId: "" }));

function check(label: string, tracks: ConductorTrackInput[]) {
  const c = buildDailyConductor({ date, episodes, tracks });
  let gaps = 0;
  for (let i = 1; i < c.items.length; i++) if (c.items[i].startSec !== c.items[i - 1].endSec) gaps++;
  const talents = c.items.filter((i) => i.kind === "listener" && i.block.startsWith("صدای شما"));
  const perUser = new Map<string, number>();
  talents.forEach((i) => perUser.set(i.listenerUserId || "", (perUser.get(i.listenerUserId || "") || 0) + 1));
  console.log(`\n# ${label} ${date}: ${c.items.length} items, ends ${c.items.at(-1)?.start}, gaps ${gaps}`);
  console.log(JSON.stringify(c.stats, null, 1));
  if (gaps) throw new Error("timeline has gaps");
  if ([...perUser.values()].some((n) => n > 1)) throw new Error("a listener got more than one slot in «صدای شما»");
  return c;
}

check("live library", live);
const synth: ConductorTrackInput[] = [...live];
for (let i = 0; i < 160; i++) synth.push({ id: `track-lib-m${i}`, title: `m${i}`, performerName: "p", category: `lib:music:santur:${["calm", "warm", "bright"][i % 3]}`, durationSeconds: 240, audioUrl: "/a" });
["poem", "lesson", "instrument", "talk"].forEach((k, j) => { for (let i = 0; i < 6; i++) synth.push({ id: `track-lib-${k}${i}`, title: k, performerName: "سیمین آوا", category: `lib:${k}`, durationSeconds: 150, audioUrl: "/a" }); });
["ident", "fal", "tip", "talent-intro"].forEach((k) => { for (let i = 0; i < 4; i++) synth.push({ id: `track-lib-${k}${i}`, title: k, performerName: "نوا", category: `lib:${k}`, durationSeconds: 15, audioUrl: "/a" }); });
[["u1", 10], ["u2", 1], ["u3", 2]].forEach(([u, n]) => { for (let i = 0; i < (n as number); i++) synth.push({ id: `track-${u}-${i}`, title: `${u}-${i}`, performerName: String(u), userId: String(u), createdAt: `2026-12-${10 + i}T10:00:00Z`, durationSeconds: 90, audioUrl: "/a" }); });
const s = check("synthetic full library", synth);
if (s.stats.songWindowHours !== 12) throw new Error("full library should get the 12 h song window");
console.log("\nOK");
