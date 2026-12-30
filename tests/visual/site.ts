import { cpSync, mkdirSync, mkdtempSync } from "node:fs";
import { join, resolve } from "node:path";

export function createTestSite(name: string) {
  const root = resolve(import.meta.dirname, "../..");
  mkdirSync(join(root, "tmp"), { recursive: true });
  const site = mkdtempSync(join(root, "tmp/visual-" + name + "-"));
  for (const path of ["astro.config.ts", "package.json", "tsconfig.json", "src"]) {
    cpSync(join(root, path), join(site, path), {
      recursive: true,
      filter: file => file !== join(root, "src/content") && !file.endsWith(".test.ts")
    });
  }
  return site;
}
