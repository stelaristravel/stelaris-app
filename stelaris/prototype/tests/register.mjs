// Lets `node --test` load the app's TypeScript modules: resolves "@/x" and extensionless imports.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const src = new URL("../src/", import.meta.url);
const EXT = ["", ".ts", ".tsx", "/index.ts"];

registerHooks({
  resolve(specifier, context, next) {
    const base = specifier.startsWith("@/")
      ? new URL(specifier.slice(2), src)
      : specifier.startsWith(".") && context.parentURL?.startsWith(src.href)
        ? new URL(specifier, context.parentURL)
        : null;
    if (base) {
      const path = fileURLToPath(base);
      const hit = EXT.map((e) => path + e).find((p) => /\.[a-z]+$/.test(p) && existsSync(p));
      if (hit) return next(pathToFileURL(hit).href, context);
    }
    return next(specifier, context);
  },
});
