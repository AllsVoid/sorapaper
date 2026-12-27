import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createDecipheriv, pbkdf2Sync } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";

// A new salt makes even unchanged keys produce different ciphertext. Check the actual plaintext.
function unlock(html: string, passphrase: string) {
  const payload = html.match(/data-encrypted-payload="([^"]+)"/);
  assert.ok(payload, "Missing encrypted payload");
  const decode = (value: string) => Buffer.from(value, "base64");
  const { salt, iterations, iv, aad, ciphertext } = JSON.parse(decode(payload[1]).toString());
  const key = pbkdf2Sync(passphrase, decode(salt), iterations, 32, "sha256");
  const decipher = createDecipheriv("aes-256-gcm", key, decode(iv));
  const bytes = decode(ciphertext);
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(bytes.subarray(-16));
  return Buffer.concat([decipher.update(bytes.subarray(0, -16)), decipher.final()]).toString();
}

test("successive Astro builds publish only the current, valid content", (t) => {
  // Keep the cache between runs, with dependencies resolved from the parent repo.
  const root = resolve(import.meta.dirname, "..");
  mkdirSync(join(root, "tmp"), { recursive: true });
  const site = mkdtempSync(join(root, "tmp/content-build-"));
  t.after(() => rmSync(site, { recursive: true, force: true, maxRetries: 3 }));
  for (const path of ["astro.config.ts", "package.json", "tsconfig.json", "src"]) {
    cpSync(join(root, path), join(site, path), {
      recursive: true,
      filter: (file) => file !== join(root, "src/content") && !file.endsWith(".test.ts")
    });
  }
  writeFileSync(join(site, "sorapaper.ts"), 'export default { site: { base: "/notes" }, space: { projects: true, stats: true } };');
  const blog = join(site, "src/content/blog");
  const project = join(site, "src/content/projects/demo.md");
  for (const folder of ["blog", "projects", "friends"]) mkdirSync(join(site, "src/content", folder), { recursive: true });
  const dist = join(site, "dist");
  const output = (path: string) => readFileSync(join(dist, path), "utf8");
  function post(file: string, fields: string, body = "") {
    writeFileSync(join(blog, file), ["---", "title: BuildFixture", "description: Test", "pubDate: 2026-01-01", fields, "---", body].join("\n"));
  }
  function astro(command: "sync" | "build", passphrase?: string, error?: RegExp) {
    const result = spawnSync(process.execPath, [join(root, "node_modules/astro/bin/astro.mjs"), command], {
      cwd: site, encoding: "utf8", env: {
        ...process.env, ASTRO_TELEMETRY_DISABLED: "1", SORAPAPER_ENCRYPTION_KEYS: undefined,
        SORAPAPER_ENCRYPTION_KEY_ROTATION: passphrase
      }
    });
    if (result.error) throw result.error;
    const log = result.stdout + result.stderr;
    if (!error) return assert.equal(result.status, 0, log);
    assert.ok(result.status, log);
    assert.match(log, error);
  }

  writeFileSync(project, "---\nname: RemovedProject\ndescription: Test\n---\n");
  post("earlier.md", "slug: rain", ':::encrypted{key="rotation"}\nPrivateMarkdown\n:::');
  post("empty.md", "");
  post("sample.mdx", "", [
    "[[rain]]", "", ':::encrypted{password="InlineFixtureKey"}', "PrivateMdx [link](/posts/private-target/)", ":::"
  ].join("\n"));
  astro("sync");
  astro("build", "rotation-A");
  assert.match(unlock(output("posts/rain/index.html"), "rotation-A"), /PrivateMarkdown/);
  assert.match(output("projects/index.html"), /RemovedProject/);
  assert.match(output("posts/empty/index.html"), /BuildFixture/);
  assert.match(output("rss.xml"), /\/notes\/posts\/rain\//);
  const mdx = output("posts/sample/index.html");
  assert.match(mdx, /href="\/notes\/posts\/rain\/"/);
  assert.match(unlock(mdx, "InlineFixtureKey"), /PrivateMdx.*\/notes\/posts\/private-target\//);
  for (const path of readdirSync(dist, { recursive: true, encoding: "utf8" })) {
    if (/\.(html|xml|js)$/.test(path)) {
      assert.doesNotMatch(output(path), /PrivateMarkdown|PrivateMdx|private-target|InlineFixtureKey|rotation-A/, path);
    }
  }

  astro("build", "rotation-B");
  const rotated = output("posts/rain/index.html");
  assert.match(unlock(rotated, "rotation-B"), /PrivateMarkdown/);
  assert.throws(() => unlock(rotated, "rotation-A"));
  astro("build", undefined, /missing passphrase/i);
  post("rain.md", "draft: true");
  astro("build", "rotation-B", /duplicate.*rain|same slug.*rain/i);
  unlinkSync(join(blog, "rain.md"));
  post("bad.md", "", ':::encrypted{password="test"}\nText[^1]\n\n[^1]: Note\n:::');
  astro("build", "rotation-B", /footnote and link definitions/i);

  for (const file of readdirSync(blog)) unlinkSync(join(blog, file));
  unlinkSync(project);
  astro("build");
  assert.ok(!existsSync(join(dist, "posts/rain/index.html")));
  assert.ok(!existsSync(join(dist, "posts/sample/index.html")));
  assert.doesNotMatch(output("index.html") + output("rss.xml"), /BuildFixture/);
  assert.doesNotMatch(output("projects/index.html"), /RemovedProject/);
});
