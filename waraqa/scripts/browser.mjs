import path from "node:path";
import fs from "node:fs";
import { ensureBrowser } from "@remotion/renderer";

// Remotion downloads a compatible shell into the local npm cache on first render.
export async function executable() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  await ensureBrowser();
  const shell = path.resolve(
    "node_modules/.remotion/chrome-headless-shell/linux64/chrome-headless-shell-linux64/chrome-headless-shell",
  );
  return fs.existsSync(shell) ? path.resolve("scripts/chrome-steady.sh") : undefined;
}
