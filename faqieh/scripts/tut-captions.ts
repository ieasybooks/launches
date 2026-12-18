// npx tsx scripts/tut-captions.ts <lang> <out.srt>: the tutorial's captions for YouTube: the narration, cut into short
// cues at its pauses and punctuation (each cue timed from the voice's own word timings), and the sheikh's words.
import fs from "node:fs";
import { tutEdit, SHEIKH_CUES } from "../src/tut/TutFilm";
import { VO } from "../src/tut/vo";
const lang = (process.argv[2] ?? "ar") as "ar" | "en";
const out = process.argv[3] ?? `out/tut-${lang}.srt`;
const ed = tutEdit(lang);
const MARKS = /[ً-ْٰـ]/;
type Cue = { a: number; b: number; text: string };
const cues: Cue[] = [];
for (const l of ed.lines) {
  const c = VO[lang][l.id];
  // (Arabic: the spoken text without its vowel marks, but for the tanween before an alif: «مفتوحًا»; the split lines'
  // captions keep every mark)
  const plainAr = () => {
    const cs = Array.from(c.chars);
    return cs.filter((ch, i) => !/[\u064B-\u0652\u0670\u0640]/.test(ch) || (ch === "\u064B" && /[اى]/.test(cs[i + 1] ?? ""))).join("")
      // («خطأًا»: spelled so for the voice, which dropped the tanween of «خطأً», owner 12-17 at 8:12; written «خطأً»)
      .replace(/خطأًا/g, "خطأً");
  };
  const words = (lang === "en" ? c.caption.replace(/فقيه/g, "Faqieh") : plainAr()).split(/\s+/).filter(Boolean);
  // each word's first letter in the voice's text (vowel marks skipped), for its start time
  const chars = Array.from(c.chars);
  const starts: number[] = [];
  let inWord = false;
  chars.forEach((ch, i) => {
    if (/\s/.test(ch)) { inWord = false; return; }
    if (!inWord && !MARKS.test(ch)) { starts.push(c.starts[i]); inWord = true; }
  });
  if (starts.length !== words.length) { cues.push({ a: l.f, b: l.f + l.dur, text: c.caption }); continue; }
  let from = 0;
  for (let i = 0; i < words.length; i++) {
    const chunk = words.slice(from, i + 1).join(" ");
    const end = i === words.length - 1;
    const brk = /[،,.:؛;؟?!»]$/.test(words[i]) && chunk.length > 18;
    if (end || brk || chunk.length > 62) {
      const a = l.f + starts[from];
      const b = end ? l.f + l.dur : l.f + starts[i + 1] - 0.05;
      cues.push({ a, b, text: chunk });
      from = i + 1;
    }
  }
}
for (const s of SHEIKH_CUES(ed, lang)) cues.push(s);
cues.sort((x, y) => x.a - y.a);
const ts = (s: number) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
fs.writeFileSync(out, cues.map((c, i) => `${i + 1}\n${ts(c.a)} --> ${ts(c.b)}\n${c.text}\n`).join("\n"));
console.log(out, cues.length, "cues");
