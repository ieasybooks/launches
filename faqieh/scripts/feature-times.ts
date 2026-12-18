// The feature films' timings: each line's start and end, the edit's named moments.
//   npx tsx scripts/feature-times.ts f7
const film = process.argv[2];
const mods: Record<string, () => Promise<any>> = {
  f2: () => import("../src/features/f2/Film2"), f3: () => import("../src/features/f3/Film3"), f4: () => import("../src/features/f4/Film4"),
  f5: () => import("../src/features/f5/Film5"), f6: () => import("../src/features/f6/Film6"), f7: () => import("../src/features/f7/Film7"),
  f8: () => import("../src/features/f8/Film8"), f11: () => import("../src/features/f11/Film11"),
};
const m = await mods[film]();
const n = film.slice(1);
const tl = m[`f${n}Timeline`]();
console.log("duration", tl.duration.toFixed(2));
for (const c of tl.order) console.log(c.id.padEnd(10), c.start.toFixed(2), (c.start + c.dur).toFixed(2));
const ed = m[`feature${n}Edit`]();
const K = ed.K ?? ed.all?.K ?? {};
console.log(Object.entries(K).map(([a, b]) => `${a} ${(b as number).toFixed(2)}`).join(" | "));
