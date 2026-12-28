import assert from "node:assert/strict";
import { once } from "node:events";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { dev } from "astro";

test("astro dev releases a failed post's slug and reloads its replacement", async (t) => {
  const root = resolve(import.meta.dirname, "..");
  mkdirSync(join(root, "tmp"), { recursive: true });
  const site = mkdtempSync(join(root, "tmp/content-dev-"));
  t.after(() => rmSync(site, { recursive: true, force: true, maxRetries: 3 }));
  for (const path of ["astro.config.ts", "package.json", "tsconfig.json", "src"]) {
    cpSync(join(root, path), join(site, path), {
      recursive: true,
      filter: (file) => file !== join(root, "src/content") && !file.endsWith(".test.ts")
    });
  }
  writeFileSync(join(site, "sorapaper.ts"), "export default {};");
  // Astro loads loggers in a separate Vite module context.
  const log = join(site, "errors.log");
  writeFileSync(log, "");
  writeFileSync(join(site, "logger.ts"), `
    import { appendFileSync } from "node:fs";
    export default () => ({ write({ message }) { appendFileSync(${JSON.stringify(log)}, message + "\\n"); } });
  `);
  const blog = join(site, "src/content/blog");
  mkdirSync(blog, { recursive: true });
  const header = "---\ntitle: DevFixture\ndescription: Test\n";
  writeFileSync(join(blog, "seed.md"), header + "pubDate: 2026-01-01\n---\nSeed");
  const server = await dev({
    root: site, server: { host: "127.0.0.1", port: 0 },
    logLevel: "error", logger: { entrypoint: "./logger.ts" }
  });
  try {
    const invalid = join(blog, "first.md");
    const reserved = header + "slug: reserved\n";
    const poll = { interval: 200, timeout: 15000 };
    writeFileSync(invalid, reserved + "---\nMissing date");
    await t.waitFor(() => assert.match(readFileSync(log, "utf8"), /first\.md[\s\S]*pubDate/), poll);
    const removed = once(server.watcher, "unlink", { signal: AbortSignal.timeout(poll.timeout) });
    unlinkSync(invalid);
    await removed;

    for (const body of ["ReplacementBody", "UpdatedBody"]) {
      writeFileSync(join(blog, "replacement.md"), reserved + "pubDate: 2026-01-01\n---\n" + body);
      await t.waitFor(async () => {
        const response = await fetch(`http://127.0.0.1:${server.address.port}/posts/reserved/`);
        const html = await response.text();
        assert.equal(response.status, 200, readFileSync(log, "utf8"));
        assert.ok(html.includes(body), "Expected " + body);
      }, poll);
    }
  } finally {
    await server.stop();
    // Astro 7 schedules content and module writes 500 ms after a watcher event.
    // Let those writes finish before the fixture directory is removed.
    await delay(1000);
  }
});
