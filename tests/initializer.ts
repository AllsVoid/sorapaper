import assert from "node:assert/strict";
import { execFileSync, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

test("published initializer creates a standalone site with Git exclusions and the original lockfile", t => {
  const root = resolve(import.meta.dirname, "..");
  const work = mkdtempSync(join(tmpdir(), "sorapaper-create-"));
  t.after(() => rmSync(work, { recursive: true, force: true, maxRetries: 3 }));

  function unpack(name: string, tarball: string) {
    const destination = join(work, "node_modules", name);
    mkdirSync(destination, { recursive: true });
    execFileSync("tar", ["-xzf", tarball, "-C", destination, "--strip-components=1"]);
    return destination;
  }

  const creator = "create-sorapaper-astro-theme";
  execSync(`npm pack ${creator}@1.0.0 --prefer-offline --ignore-scripts --silent`, { cwd: work });
  const archive = join(work, `${creator}-1.0.0.tgz`);
  assert.equal(createHash("sha512").update(readFileSync(archive)).digest("base64"),
    "sf9M/2G6MN6iRQqfm4lRWoPuCJ90InbUb3I+2V6cSGC4RT0HuiAMzP6x/I+7GneDBr7J4MuiQPYBzO1X7oQkJA==");
  const packageDir = unpack(creator, archive);

  // Run the template's npm lifecycle hooks only in a disposable copy.
  const cwd = join(work, "template");
  mkdirSync(cwd);
  for (const file of [
    "package.json", "src", "public", "scripts", "pnpm-lock.yaml", "pnpm-workspace.yaml",
    "sorapaper.ts", "astro.config.ts", "tsconfig.json", "wrangler.jsonc", ".npmignore", ".gitignore"
  ]) cpSync(join(root, file), join(cwd, file), { recursive: true });
  execSync("npm pack --offline --silent", { cwd, env: { ...process.env, npm_config_cache: join(work, "cache") } });
  const tarball = readdirSync(cwd).find(file => file.endsWith(".tgz"));
  assert.ok(tarball);
  unpack("sorapaper-astro-theme", join(cwd, tarball));
  const site = join(work, "my blog");
  const run = (...args: string[]) => execFileSync(process.execPath, [join(packageDir, "bin/create.mjs"), ...args],
    { cwd: work, encoding: "utf8", stdio: "pipe" });
  assert.match(run("--help"), /npm create sorapaper-astro-theme/);
  assert.match(run(site), /Created SoraPaper/);
  assert.throws(() => run(site), /Refusing to overwrite/);
  const version = execFileSync(process.execPath, ["--experimental-strip-types", "scripts/cli.ts", "--version"],
    { cwd: site, encoding: "utf8" });
  assert.equal(version.trim(), JSON.parse(readFileSync(join(site, "package.json"), "utf8")).version);
  for (const path of ["pnpm-lock.yaml", "sorapaper.ts", "src/pages/index.astro", "scripts/upgrade.ts", "scripts/new.ts", "scripts/doctor.ts", "public/favicon.svg"]) {
    assert.deepEqual(readFileSync(join(site, path)), readFileSync(join(root, path)), path);
  }
  assert.ok(!existsSync(join(site, ".sorapaper-package")));
  assert.ok(!existsSync(join(site, "packages")));
  assert.ok(existsSync(join(site, ".gitignore")));
  execFileSync("git", ["init", "--quiet"], { cwd: site });
  const ignored = [
    ".env", ".env.local", ".dev.vars", ".dev.vars.preview", ".wrangler/state/x",
    "node_modules/x", ".astro/types.d.ts", "dist/index.html", "tsconfig.tsbuildinfo",
    ".sorapaper-package/pnpm-lock.yaml", "my-blog-1.0.0.tgz"
  ];
  const files = [
    ...ignored, ".env.example", ".dev.vars.example", "wrangler.jsonc", "public/downloads/example.tgz",
    "pnpm-lock.yaml", "sorapaper.ts", ".gitignore"
  ];
  const result = execFileSync("git", [
    "--git-dir=.git", "--work-tree=.", "-c", "core.excludesFile=", "check-ignore", "--", ...files
  ], { cwd: site, encoding: "utf8" });
  assert.deepEqual(result.trim().split(/\r?\n/), ignored);
});
