import assert from "node:assert/strict";
import { execFileSync, execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

test("packed initializer creates a standalone site with Git exclusions and the original lockfile", t => {
  const root = resolve(import.meta.dirname, "..");
  const work = mkdtempSync(join(tmpdir(), "sorapaper-create-"));
  t.after(() => rmSync(work, { recursive: true, force: true, maxRetries: 3 }));

  // Run npm lifecycle hooks only in disposable copies. Unpack both packages without a registry.
  function pack(source: string, name: string, files: string[]) {
    const cwd = join(work, name);
    mkdirSync(cwd);
    for (const file of files) cpSync(join(source, file), join(cwd, file), { recursive: true });
    execSync("npm pack --offline --silent", { cwd, env: { ...process.env, npm_config_cache: join(work, "cache") } });
    const tarball = readdirSync(cwd).find(file => file.endsWith(".tgz"));
    assert.ok(tarball);
    const destination = join(work, "node_modules", name);
    mkdirSync(destination, { recursive: true });
    execFileSync("tar", ["-xzf", tarball, "-C", destination, "--strip-components=1"], { cwd });
    return destination;
  }

  const creator = "create-sorapaper-astro-theme";
  const packageDir = pack(join(root, "packages", creator), creator, ["package.json", "bin", "gitignore", ".npmignore"]);
  pack(root, "sorapaper-astro-theme", [
    "package.json", "src", "public", "scripts", "pnpm-lock.yaml", "pnpm-workspace.yaml",
    "sorapaper.ts", "astro.config.ts", "tsconfig.json", "wrangler.jsonc", ".npmignore"
  ]);
  const site = join(work, "my blog");
  const run = (...args: string[]) => execFileSync(process.execPath, [join(packageDir, "bin/create.mjs"), ...args],
    { cwd: work, encoding: "utf8", stdio: "pipe" });
  assert.match(run("--help"), /pnpm create/);
  assert.match(run(site), /pnpm run cli/);
  assert.throws(() => run(site), /Refusing to overwrite/);
  const version = execFileSync(process.execPath, ["--experimental-strip-types", "scripts/cli.ts", "--version"],
    { cwd: site, encoding: "utf8" });
  assert.equal(version.trim(), JSON.parse(readFileSync(join(site, "package.json"), "utf8")).version);
  for (const path of ["pnpm-lock.yaml", "sorapaper.ts", "src/pages/index.astro", "scripts/upgrade.ts", "scripts/new.ts", "scripts/doctor.ts", "public/favicon.svg"]) {
    assert.deepEqual(readFileSync(join(site, path)), readFileSync(join(root, path)), path);
  }
  assert.ok(!existsSync(join(site, ".sorapaper-package")));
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
