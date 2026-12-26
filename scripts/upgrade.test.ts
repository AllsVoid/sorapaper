import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test, { type TestContext } from "node:test";
import { upgrade } from "./upgrade.ts";

function put(root: string, files: Record<string, string>) {
  for (const [name, data] of Object.entries(files)) {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, data);
  }
}

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "sorapaper-upgrade-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const site = join(root, "my site");
  const base = join(root, "old");
  const template = join(root, "new");
  for (const dir of [site, base, template]) {
    put(dir, {
      "package.json": JSON.stringify({ name: "sorapaper-astro-theme", version: dir === template ? "1.5.0" : "1.4.0" }),
      "sorapaper.ts": "throw new Error('never import the site configuration')",
      "src/pages/index.astro": dir === template ? "new" : "old"
    });
  }
  return { site, base, template, read: (name: string) => readFileSync(join(site, name), "utf8") };
}

test("preview a scaffold upgrade, apply clean changes and repeat without writes", t => {
  const { site, base, template, read } = fixture(t);
  const privateFiles = ["sorapaper.ts", "src/content/blog/test.ts", "public/app.ts", "pnpm-lock.yaml", ".env"];
  for (const name of privateFiles) put(template, { [name]: "example" });
  for (const name of privateFiles) put(site, { [name]: "personal" });
  put(template, { "scripts/upgrade.ts": "command", "src/lib/new.ts": "feature", "src/content/example.ts": "example" });
  const args = ["--site", "../my site", "--base", base];
  const preview = upgrade(args, template);
  assert.equal(preview.code, 0);
  assert.match(preview.output, /Dry run: SoraPaper 1.4.0 -> 1.5.0/);
  assert.match(preview.output, /UPDATE src\/pages\/index.astro/);
  assert.equal(read("src/pages/index.astro"), "old");
  assert.equal(existsSync(join(site, "scripts")), false);
  assert.equal(upgrade([...args, "--apply"], template).code, 0);
  assert.equal(read("src/pages/index.astro"), "new");
  assert.equal(read("scripts/upgrade.ts"), "command");
  assert.equal(read("src/lib/new.ts"), "feature");
  for (const name of privateFiles) assert.equal(read(name), "personal");
  assert.equal(existsSync(join(site, "src/content/example.ts")), false);
  assert.match(upgrade([...args, "--apply"], template).output, /0 safe change/);
});

test("three-way comparison preserves edits, deletions, new file collisions and upstream removals", t => {
  const { site, base, template, read } = fixture(t);
  put(base, { "src/lib/deleted.ts": "old", "src/lib/gone.ts": "old", "src/styles/global.css": "same" });
  put(site, { "src/pages/index.astro": "mine", "src/lib/gone.ts": "old", "src/lib/add.ts": "mine", "src/styles/global.css": "mine" });
  put(template, { "src/lib/deleted.ts": "changed", "src/lib/add.ts": "new", "src/styles/global.css": "same" });
  const { output, code } = upgrade(["--template", template, "--base", base, "--apply"], site);
  assert.equal(code, 2);
  assert.match(output, /4 item/);
  assert.match(output, /gone.ts \(removed upstream\)/);
  assert.doesNotMatch(output, /global.css/);
  assert.equal(read("src/pages/index.astro"), "mine");
  assert.equal(read("src/styles/global.css"), "mine");
  assert.equal(read("src/lib/gone.ts"), "old");
  assert.equal(read("src/lib/add.ts"), "mine");
  assert.equal(existsSync(join(site, "src/lib/deleted.ts")), false);
});

test("two-way upgrade adds files and reports manual v1.x migration without exposing local values", t => {
  const { site, template, read } = fixture(t);
  const pkg = JSON.stringify({ name: "my-blog", dependencies: { astro: "private-url", extra: "1" } });
  put(site, { "package.json": pkg, "astro.config.mjs": "custom" });
  put(template, {
    "package.json": JSON.stringify({
      name: "sorapaper-astro-theme", version: "1.5.0", dependencies: { astro: "7" }, scripts: { "upgrade:theme": "node ..." }
    }),
    "astro.config.ts": "default", "src/lib/new.ts": "feature"
  });
  const { output, code } = upgrade(["--template", template, "--apply"], site);
  assert.equal(code, 2);
  assert.match(output, /supply --base/);
  assert.match(output, /dependencies: astro/);
  assert.match(output, /scripts: upgrade:theme/);
  assert.match(output, /Merge astro.config.mjs/);
  assert.doesNotMatch(output, /private-url/);
  assert.equal(read("src/pages/index.astro"), "old");
  assert.equal(read("src/lib/new.ts"), "feature");
  assert.equal(read("package.json"), pkg);
  assert.equal(read("astro.config.mjs"), "custom");
  assert.equal(existsSync(join(site, "astro.config.ts")), false);
});

test("reject ambiguous, overlapping and unrelated projects before applying changes", t => {
  const { site, template, read } = fixture(t);
  assert.throws(() => upgrade(["--apply"], site), /Usage/);
  assert.throws(() => upgrade(["--site", site, "--template", template], site), /Usage/);
  assert.throws(() => upgrade(["--site", join(site, "src", "..")], site), /non-overlapping/);
  assert.throws(() => upgrade(["--template", join(site, "src")], site), /non-overlapping/);
  put(template, { "package.json": '{"name":"other"}' });
  assert.throws(() => upgrade(["--template", template, "--apply"], site), /SoraPaper/);
  assert.equal(read("src/pages/index.astro"), "old");
});

test("ignore line-ending-only upgrades while requiring exact base bytes before replacement", t => {
  const { site, template, base, read } = fixture(t);
  put(base, { "src/lib/code.ts": "old\n", "src/styles/global.css": "same\r\n" });
  put(site, { "src/lib/code.ts": "old\r\n", "src/styles/global.css": "same\r\n" });
  put(template, { "src/lib/code.ts": "new\n", "src/styles/global.css": "same\n" });
  const { output, code } = upgrade(["--template", template, "--base", base, "--apply"], site);
  assert.equal(code, 2);
  assert.match(output, /REVIEW src\/lib\/code.ts/);
  assert.doesNotMatch(output, /global.css/);
  assert.equal(read("src/lib/code.ts"), "old\r\n");
  assert.equal(read("src/styles/global.css"), "same\r\n");
});

test("reject linked directories in both directions before writing any files", t => {
  const { site, template, base, read } = fixture(t);
  put(template, { "src/styles/global.css": "theme" });
  try {
    symlinkSync(base, join(site, "src/styles"), "junction");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EPERM") return t.skip("Directory links unavailable");
    throw error;
  }
  assert.throws(() => upgrade(["--site", site, "--base", base, "--apply"], template), /Unsafe/);
  assert.equal(read("src/pages/index.astro"), "old");
  assert.equal(existsSync(join(base, "global.css")), false);
  assert.throws(() => upgrade(["--template", site, "--apply"], template), /Unsafe/);
});
