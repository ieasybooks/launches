// npx tsx scripts/tut-times.ts <lang> [-v]: the tutorial's length, chapters (YouTube times), pieces and lines
import { CHAPTER_NAMES, tutEdit } from "../src/tut/TutFilm";
const lang = (process.argv[2] ?? "ar") as "ar" | "en";
const ed = tutEdit(lang);
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
console.log("duration", ed.duration.toFixed(2), mmss(ed.duration));
for (const c of ed.chapters) console.log("chapter", mmss(c.f), CHAPTER_NAMES[lang][c.id]);
if (process.argv.includes("-v")) {
  for (const p of ed.pieces) console.log("piece", `${p.take} ${p.va.toFixed(2)}–${p.vb.toFixed(2)}`, `film ${p.f0.toFixed(2)}–${p.f1.toFixed(2)} xf ${p.xf}${p.seam ? " seam" : ""}${p.dayIn ? " day" : ""}`);
  for (const l of ed.lines) console.log("line", l.id.padEnd(12), l.f.toFixed(2), (l.f + l.dur).toFixed(2));
  for (const z of ed.zooms) console.log("zoom", z.f.toFixed(2), JSON.stringify(z.r));
}
// lines overlapping one another
for (let i = 1; i < ed.lines.length; i++) if (ed.lines[i].f < ed.lines[i - 1].f + ed.lines[i - 1].dur - 0.01) console.log("OVERLAP", ed.lines[i - 1].id, ed.lines[i].id);
