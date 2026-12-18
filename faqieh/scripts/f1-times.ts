// prints feature film 1's timeline and its edit: each narration part's start and end, the film time each step is
// answered, and the cuts (npx esbuild scripts/f1-times.ts --bundle --platform=node --loader:.wav=empty … then node)
import { feature1Edit } from "../src/features/f1/Film1";
import { f1Timeline } from "../src/features/f1/plan";
const tl = f1Timeline();
console.log("duration", tl.duration.toFixed(2));
for (const c of tl.order) console.log(c.id.padEnd(8), c.start.toFixed(2), c.end.toFixed(2));
const ed = feature1Edit();
console.log(Object.entries(ed.K).map(([k, v]) => `${k} ${v.toFixed(2)}`).join("\n"));
if (process.argv.includes("--cuts")) for (const b of ed.beats) console.log(`cut ${b.at.toFixed(2)} from ${b.from.toFixed(2)}${b.until !== undefined ? ` until ${b.until.toFixed(2)}` : ""}${b.xf ? ` xf ${b.xf}` : ""}`);
console.log("rises", ed.rises.map((r) => `${r.at.toFixed(2)} ${r.under.toFixed(2)}→${r.over.toFixed(2)} scroll ${r.scroll}`).join("; "));
