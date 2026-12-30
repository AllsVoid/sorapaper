import { existsSync, globSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { parseFrontmatter } from "@astrojs/markdown-remark";
import config from "../sorapaper.ts";
import { postSlug } from "../src/lib/content-schema.ts";
import { getTagSlug } from "../src/lib/post-data.ts";
import { assertPostSlugAvailable, isContentFile, resolvePostSlug } from "../src/lib/post-slug.ts";

const usage = 'Usage: pnpm new post "Title" [--lang zh|en] [--slug my-post]\n       pnpm new moment "Text" [--lang zh|en]';

export function createDraft(args: string[], root = process.cwd()) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { lang: { type: "string" }, slug: { type: "string" } }
  });
  const [command, ...words] = positionals;
  const title = words.join(" ").trim();
  const lang = values.lang ?? config.site?.defaultLocale ?? "zh";
  if (!title || !["zh", "en"].includes(lang)) throw new Error(usage);

  if (command === "moment") {
    if (values.slug !== undefined) throw new Error(usage);
    const date = new Date().toISOString();
    const directory = join(root, "src/content/moments");
    mkdirSync(directory, { recursive: true });
    const target = join(directory, date.replace(/[:.]/g, "-") + "-" + lang + ".md");
    const content = ["---", "date: " + date, "lang: " + lang, "draft: true", "---", "", title, ""].join("\n");
    writeFileSync(target, content, { flag: "wx" });
    return target;
  }
  if (command !== "post") throw new Error(usage);

  const generated = getTagSlug(title).replace(/[-_]+/g, "-").replace(/^-|-$/g, "");
  const parsed = postSlug.safeParse(values.slug ?? generated);
  if (!parsed.success) throw new Error("Invalid slug. " + parsed.error.issues[0].message);
  const slug = parsed.data;
  const segments = slug.split("/");
  const filename = segments.pop();
  const blog = join(root, "src/content/blog");
  mkdirSync(blog, { recursive: true });
  for (const file of globSync("**/*.{md,mdx}", { cwd: blog })) {
    if (!isContentFile(file, true)) continue;
    const path = join(blog, file);
    if (!lstatSync(path).isFile()) continue;
    const { frontmatter } = parseFrontmatter(readFileSync(path, "utf8"));
    if (resolvePostSlug(file, frontmatter.slug) === slug) {
      assertPostSlugAvailable(slug, slug + ".md", file.split(sep).join("/"));
    }
  }

  let directory = blog;
  for (const segment of segments) {
    directory = join(directory, segment);
    if (!existsSync(directory)) mkdirSync(directory);
    if (!lstatSync(directory).isDirectory()) throw new Error("Invalid post directory: " + directory);
  }

  const target = join(directory, filename + ".md");
  const mdx = join(directory, filename + ".mdx");
  if (existsSync(mdx)) throw new Error("Post already exists: " + mdx);
  const content = [
    "---",
    "title: " + JSON.stringify(title),
    'description: ""',
    "slug: " + JSON.stringify(slug),
    "lang: " + lang,
    "pubDate: " + new Date().toISOString().slice(0, 10),
    "tags: []",
    "draft: true",
    "---",
    "",
    ""
  ].join("\n");
  writeFileSync(target, content, { flag: "wx" });
  return target;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log("Created draft " + createDraft(process.argv.slice(2)));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
