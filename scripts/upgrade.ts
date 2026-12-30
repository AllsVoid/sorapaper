import { randomUUID } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const usage = `Usage: pnpm run upgrade:theme (--site DIR | --template DIR) [--base DIR] [--apply]
       npm run upgrade:theme -- (--site DIR | --template DIR) [--base DIR] [--apply]
  --site DIR      Run from a clean new template, targeting your existing site.
  --template DIR  Run from your site, using a clean new template.
  --base DIR      Clean copy of the release your site started from.
  --apply         Write safe changes only. Default: dry run. Back up your site first.`;

function directory(cwd: string, path: string) {
  const root = resolve(cwd, path);
  if (!path || !lstatSync(root).isDirectory()) throw new Error("Expected a directory, not a link: " + root);
  return realpathSync(root);
}

function contains(parent: string, child: string) {
  const path = relative(parent, child);
  return !isAbsolute(path) && path !== ".." && !path.startsWith(".." + sep);
}

// Check each component before reading or creating anything through it.
function read(root: string, path: string) {
  let file = root;
  const parts = path.split("/");
  for (const [index, part] of parts.entries()) {
    file = join(file, part);
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat) return undefined;
    if (index === parts.length - 1 ? !stat.isFile() : !stat.isDirectory()) {
      throw new Error("Unsafe link or unexpected file type: " + file);
    }
  }
  return readFileSync(file);
}

function manifest(root: string, template: boolean) {
  const bytes = read(root, "package.json");
  if (!bytes || !read(root, "sorapaper.ts") || !lstatSync(join(root, "src")).isDirectory()) {
    throw new Error("Expected a SoraPaper project: " + root);
  }
  const pkg = JSON.parse(bytes.toString());
  if (template && (pkg.name !== "sorapaper-astro-theme" || !/^1\.\d+\.\d+/.test(pkg.version))) {
    throw new Error("Expected a clean SoraPaper 1.x template: " + root);
  }
  return pkg;
}

const sourceEntries = new Set([
  "components", "config", "content.config.ts", "i18n", "layouts", "lib", "pages", "scripts", "styles", "types"
]);

function themeFiles(root: string) {
  const files = new Set<string>();
  function visit(dir: string) {
    const folder = join(root, dir);
    const stat = lstatSync(folder, { throwIfNoEntry: false });
    if (!stat) return;
    if (!stat.isDirectory()) throw new Error("Unsafe template directory: " + folder);
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const name = entry.name;
      if (name.startsWith(".") || (dir === "src" && !sourceEntries.has(name))) continue;
      if (/[\\:\x00-\x1f]/.test(name) || /[. ]$/.test(name) || entry.isSymbolicLink()) {
        throw new Error("Unsafe template entry: " + join(folder, name));
      }
      const path = dir + "/" + name;
      if (entry.isDirectory()) {
        if (dir !== "scripts") visit(path);
      } else if (dir === "scripts" ? name.endsWith(".ts") : /\.(astro|css|ts|m?js)$/.test(name)) {
        files.add(path);
      }
    }
  }
  visit("src");
  visit("scripts");
  return files;
}

type Change = { path: string; before?: Buffer; after: Buffer };

// Avoid reporting checkout-only line ending differences. Replacements still require an exact base match.
function sameSource(current: Buffer | undefined, next: Buffer) {
  return current && (current.equals(next) ||
    current.toString("latin1").replaceAll("\r\n", "\n") === next.toString("latin1").replaceAll("\r\n", "\n"));
}

function applyChange(site: string, { path, before, after }: Change) {
  const file = join(site, path);
  const current = read(site, path);
  if (before ? !current?.equals(before) : current) throw new Error("File changed during upgrade: " + path);
  if (!before) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, after, { flag: "wx" });
    return;
  }
  const temp = file + "." + randomUUID();
  writeFileSync(temp, after, { flag: "wx", mode: lstatSync(file).mode });
  try {
    renameSync(temp, file);
  } catch (error) {
    unlinkSync(temp);
    throw error;
  }
}

export function upgrade(args: string[], cwd = process.cwd()) {
  const { values } = parseArgs({
    args: args[0] === "--" ? args.slice(1) : args,
    options: {
      site: { type: "string" }, template: { type: "string" }, base: { type: "string" },
      apply: { type: "boolean" }, help: { type: "boolean", short: "h" }
    }
  });
  if (values.help) return { output: usage, code: 0 };
  if ((values.site === undefined) === (values.template === undefined)) throw new Error(usage);
  const site = directory(cwd, values.site ?? ".");
  const template = directory(cwd, values.template ?? ".");
  const base = values.base === undefined ? undefined : directory(cwd, values.base);
  const roots = base ? [site, template, base] : [site, template];
  if (roots.some((root, i) => roots.some((other, j) => i !== j && contains(root, other)))) {
    throw new Error("Use separate, non-overlapping directories for the site and templates.");
  }

  const local = manifest(site, false);
  const next = manifest(template, true);
  const previous = base && manifest(base, true);
  const files = themeFiles(template);
  const oldFiles = base ? themeFiles(base) : new Set<string>();
  const changes: Change[] = [];
  const review: string[] = [];
  for (const path of [...new Set([...files, ...oldFiles])].sort()) {
    const current = read(site, path);
    if (!files.has(path)) {
      if (current) review.push(path + " (removed upstream)");
      continue;
    }
    const after = read(template, path);
    if (!after) throw new Error("Missing template file: " + path);
    if (sameSource(current, after)) continue;
    const before = base && oldFiles.has(path) ? read(base, path) : undefined;
    if (sameSource(before, after)) continue; // Local edit or deletion, unchanged upstream.
    if (current ? before?.equals(current) : !before) {
      changes.push({ path, before: current, after });
    } else {
      review.push(path + (base ? " (local change)" : " (supply --base to compare)"));
    }
  }

  for (const key of ["dependencies", "devDependencies", "scripts"]) {
    const different = Object.keys(next[key] ?? {}).filter(name => next[key][name] !== local[key]?.[name]);
    if (different.length) review.push("package.json " + key + ": " + different.join(", "));
  }
  for (const path of ["astro.config.ts", "tsconfig.json"]) {
    const upstream = read(template, path);
    if (upstream && !sameSource(read(site, path), upstream)) review.push(path);
  }
  if (read(site, "astro.config.mjs")) {
    review.push("Merge astro.config.mjs into astro.config.ts, update custom .mjs imports to .ts, then retire old files.");
  }

  if (values.apply) for (const change of changes) applyChange(site, change);
  const output = [
    `${values.apply ? "Applied" : "Dry run"}: SoraPaper ${previous?.version ?? local.version} -> ${next.version} in ${site}`,
    ...changes.map(({ path, before }) => (before ? "UPDATE " : "ADD ") + path),
    ...review.map(item => "REVIEW " + item),
    `${changes.length} safe change(s), ${review.length} item(s) for manual review.`,
    "Preserved sorapaper.ts, src/content/, public/, root configuration, package.json and lockfiles.",
    "Review the changelog and merge required settings and dependencies. Run pnpm install, pnpm run doctor and pnpm run build."
  ].join("\n");
  return { output, code: review.length ? 2 : 0 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { output, code } = upgrade(process.argv.slice(2));
    console.log(output);
    process.exitCode = code;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
