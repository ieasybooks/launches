// Rebuilds the media files that are committed in parts (GitHub refuses files over 100 MB): every
// public/**/<name>.part-00, .part-01, … is joined into public/**/<name> and checked against its SHA-256 below.
// Runs after `npm ci` (package.json "postinstall"); run it again with `node scripts/join_parts.mjs`.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILES = {
  "public/video/lesson-320680-749.mp4": "5d6c33ef27c653013daa81c771069d8d58f1a29029cc1146fa2923f9b02c8c95",
  "public/video/lesson-1767-145.mp4": "427312e52b9ac50c0c00f93741dbff4d8901d159b67fe9136e54e43fc93a8438",
};

const sha256 = (file) => createHash("sha256").update(fs.readFileSync(file)).digest("hex");

for (const [rel, want] of Object.entries(FILES)) {
  const out = path.join(ROOT, rel);
  if (fs.existsSync(out) && sha256(out) === want) continue;
  const dir = path.dirname(out);
  const parts = fs
    .readdirSync(dir)
    .filter((f) => f.startsWith(`${path.basename(out)}.part-`))
    .sort();
  if (parts.length === 0) throw new Error(`${rel}: no parts found`);
  const tmp = `${out}.joining`;
  fs.writeFileSync(tmp, Buffer.concat(parts.map((p) => fs.readFileSync(path.join(dir, p)))));
  const got = sha256(tmp);
  if (got !== want) {
    fs.rmSync(tmp);
    throw new Error(`${rel}: joined file's SHA-256 is ${got}, expected ${want}`);
  }
  fs.renameSync(tmp, out);
  console.log(`joined ${rel} from ${parts.length} parts`);
}
