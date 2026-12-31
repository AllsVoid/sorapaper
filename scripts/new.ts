import { existsSync, globSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { parseFrontmatter } from "@astrojs/markdown-remark";
import { themeConfig } from "../src/config/theme.ts";
import {
  blogSchema, collectionsSchema, friendsSchema, momentsSchema, photosSchema, postSlug, projectsSchema
} from "../src/lib/content-schema.ts";
import { getTagSlug } from "../src/lib/post-data.ts";
import { assertPostSlugAvailable, isContentFile, resolvePostSlug } from "../src/lib/post-slug.ts";

const commands = {
  post: { folder: "blog", schema: blogSchema, flags: "slug lang mdx description excerpt category tags translation-key series series-order series-total pinned no-comments no-toc cover cover-alt related" },
  moment: { folder: "moments", schema: momentsSchema, flags: "lang date summary mood tags" },
  photo: { folder: "photos", schema: photosSchema, flags: "slug src date album album-title live exif camera lens exposure" },
  project: { folder: "projects", schema: projectsSchema, flags: "slug description status tech repository demo order cover related" },
  collection: { folder: "collections", schema: collectionsSchema, flags: "slug kind creator status rating date note cover href related" },
  friend: { folder: "friends", schema: friendsSchema, flags: "slug href description avatar tags" }
} as const;
type Command = keyof typeof commands;
const switches = new Set(["dry-run", "mdx", "pinned", "no-comments", "no-toc", "exif"]);
const kinds = ["book", "movie", "music"];
const optionNames = new Set(["dry-run", ...Object.values(commands).flatMap(({ flags }) => flags.split(" "))]);
const options = Object.fromEntries([...optionNames].map(key =>
  [key, { type: switches.has(key) ? "boolean" : "string" } as const]
));

const newUsage = `Usage: pnpm new <type> "Text" [options]
       npm run new -- <type> "Text" [options]
       PowerShell: npm.cmd run new -- <type> "Text" [options]

  post "Title"                         Markdown draft (use --mdx for MDX)
  moment "Text"                        Moment draft with a timestamp
  photo "Alt text" --src /photo.jpg    Photo draft (use --album for albums)
  project "Name" --description "Text"  Project draft
  collection "Name" --kind book        Shelf draft (book, movie or music)
  friend "Name" --href https://...     Public friend link, no draft field

Use book, movie or music as shortcuts for collection --kind.
Lists (tags, tech, related) accept comma-separated values.
--dry-run previews the file without writing. Options by type:
${Object.entries(commands).map(([name, { flags }]) =>
  "  " + name + ": " + flags.split(" ").map(key => "--" + key + (switches.has(key) ? "" : " VALUE")).join(" ")
).join("\n")}`;

function checkBlogSlug(blog: string, slug: string, filename: string) {
  if (!existsSync(blog)) return;
  for (const file of globSync("**/*.{md,mdx}", { cwd: blog })) {
    if (!isContentFile(file, true)) continue;
    const path = join(blog, file);
    if (!lstatSync(path).isFile()) continue;
    const { frontmatter } = parseFrontmatter(readFileSync(path, "utf8"));
    if (resolvePostSlug(file, frontmatter.slug) === slug) {
      assertPostSlugAvailable(slug, filename, file.split(sep).join("/"));
    }
  }
}

function planEntry(args: string[], root: string) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true, options
  });
  const [type, ...words] = positionals;
  const text = words.join(" ").trim();
  const shortcut = kinds.includes(type);
  const command = shortcut ? "collection" : type;
  if (!Object.hasOwn(commands, command) || !text) throw new Error(newUsage);
  const { folder, schema, flags } = commands[command as Command];
  const allowed = flags.split(" ");
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (key === "dry-run") continue;
    if (!allowed.includes(key) || (shortcut && key === "kind")) {
      throw new Error("Unexpected option --" + key + " for " + type + ".\n" + newUsage);
    }
    if (typeof value === "string" && !value.trim()) throw new Error("Missing value for --" + key);
    if (["slug", "mdx", "cover-alt"].includes(key)) continue;
    const field = key.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    if (key === "no-comments") fields.comments = false;
    else if (key === "no-toc") fields.toc = false;
    else if (["tags", "tech", "related"].includes(key)) fields[field] = String(value).split(",").map(s => s.trim()).filter(Boolean);
    else if (["series-order", "series-total", "rating", "order"].includes(key)) fields[field] = Number(value);
    else fields[field] = value;
  }

  const now = new Date().toISOString();
  const lang = fields.lang ?? themeConfig.site.defaultLocale;
  if (lang !== "zh" && lang !== "en") throw new Error("Expected --lang zh or en.\n" + newUsage);
  const generated = command === "moment" ? now.replace(/[:.]/g, "-") + "-" + lang
    : getTagSlug(text).replace(/[-_]+/g, "-").replace(/^-|-$/g, "");
  const parsed = postSlug.safeParse(values.slug ?? generated);
  if (!parsed.success) throw new Error("Invalid slug. " + parsed.error.issues[0].message);
  const slug = parsed.data;

  let data: Record<string, unknown>;
  switch (command) {
    case "post":
      if (fields.seriesOrder && !fields.series) throw new Error("--series-order requires --series");
      if (values["cover-alt"] && !fields.cover) throw new Error("--cover-alt requires --cover");
      if (fields.cover) fields.cover = { src: fields.cover, alt: values["cover-alt"] ?? text };
      data = { title: text, description: "", slug, lang, pubDate: now.slice(0, 10), tags: [], ...fields };
      break;
    case "moment":
      data = { date: now, lang, ...fields };
      break;
    case "photo":
      if (fields.albumTitle && !fields.album) throw new Error("--album-title requires --album");
      data = { alt: text, date: now.slice(0, 10), ...fields };
      break;
    case "friend":
      if (!/^https?:\/\//i.test(String(fields.href))) throw new Error("A friend needs --href https://...");
      data = { name: text, description: "", ...fields };
      break;
    default:
      data = { name: text, ...fields };
      if (shortcut) data.kind = type;
  }
  if (command !== "friend") data.draft = true;
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(type + " --" + issue.path.join(".") + ": " + issue.message);
  }
  const lines = Object.entries(data).map(([key, value]) =>
    key + ": " + (key === "lang" ? value : JSON.stringify(value)));
  const body = command === "moment" ? text + "\n" : "";
  const content = ["---", ...lines, "---", "", body].join("\n");

  const parts = slug.split("/");
  const name = parts.pop()!;
  const extension = values.mdx ? ".mdx" : ".md";
  let directory = root;
  for (const segment of ["src", "content", folder, ...parts]) {
    directory = join(directory, segment);
    const stat = lstatSync(directory, { throwIfNoEntry: false });
    if (stat && !stat.isDirectory()) throw new Error("Invalid content directory: " + directory);
  }
  const target = join(directory, name + extension);
  if (folder === "blog") {
    checkBlogSlug(join(root, "src/content/blog"), slug, slug + extension);
    const other = join(directory, name + (values.mdx ? ".md" : ".mdx"));
    if (existsSync(other)) throw new Error("Post already exists: " + other);
  }
  if (values["dry-run"] && existsSync(target)) throw new Error("File already exists: " + target);
  return { target, directory, content, folder, dryRun: values["dry-run"] };
}

function writeEntry(entry: ReturnType<typeof planEntry>) {
  if (!entry.dryRun) {
    mkdirSync(entry.directory, { recursive: true });
    writeFileSync(entry.target, entry.content, { flag: "wx" });
  }
  return entry.target;
}

export function createDraft(args: string[], root = process.cwd()) {
  return writeEntry(planEntry(args, root));
}

export function runNew(args: string[]) {
  if (args[0] === "--") args = args.slice(1);
  const flags = args.includes("--") ? args.slice(0, args.indexOf("--")) : args;
  if (flags.includes("--help") || flags.includes("-h")) return console.log(newUsage);
  const entry = planEntry(args, process.cwd());
  if (entry.dryRun) return console.log("Preview " + entry.target + "\n" + entry.content);
  const target = writeEntry(entry);
  const { folder } = entry;
  console.log((folder === "friends" ? "Created public friend link " : "Created draft ") + target);
  if (folder !== "friends" && folder !== "blog" && !themeConfig.space[folder]) {
    console.warn("Enable space." + folder + " in sorapaper.ts to display this section.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    runNew(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
