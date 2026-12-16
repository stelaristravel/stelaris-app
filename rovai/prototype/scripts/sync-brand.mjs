// Copies the brand master files into the prototype (PROTOTYPE_SPEC §2).
//   ../brand/tokens.css  -> src/styles/brand-tokens.css
//   ../brand/logo/*      -> public/brand/
// Runs on predev and prebuild. brand/ stays the master: never edit the copies.
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const brand = path.resolve(root, "..", "brand");

const tokensSrc = path.join(brand, "tokens.css");
const tokensDst = path.join(root, "src", "styles", "brand-tokens.css");
const logoSrc = path.join(brand, "logo");
const logoDst = path.join(root, "public", "brand");

const banner =
  "/* SYNCED COPY of ../../../brand/tokens.css by scripts/sync-brand.mjs.\n" +
  "   Do not edit here: change brand/tokens.css and re-run `npm run sync-brand`. */\n\n";

await mkdir(path.dirname(tokensDst), { recursive: true });
await writeFile(tokensDst, banner + (await readFile(tokensSrc, "utf8")));

await mkdir(logoDst, { recursive: true });
const logos = (await readdir(logoSrc)).filter((f) => !f.startsWith("."));
await Promise.all(logos.map((f) => copyFile(path.join(logoSrc, f), path.join(logoDst, f))));

console.log(`sync-brand: tokens.css + ${logos.length} logo file(s) copied from brand/`);
