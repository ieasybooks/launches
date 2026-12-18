// scratch: prints a مشايخ film's lesson and phone beats (seconds): npx esbuild … | node - <key>
import { SPECS } from "../src/mashayikh/spec";
import { makeMashayikh, mashayikhTimeline } from "../src/mashayikh/plan";
const key = process.argv[2] ?? "ar";
const spec = SPECS.find((s) => s.key === key)!;
const m = makeMashayikh(mashayikhTimeline(spec), spec) as any;
const r = (o: any): any => (typeof o === "number" ? Math.round(o * 100) / 100 : Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "number" || (v && typeof v === "object")).map(([k, v]) => [k, r(v)])));
console.log(JSON.stringify({ lesson: r(m.lesson), phone: r(m.phone) }));
