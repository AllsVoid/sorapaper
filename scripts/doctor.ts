import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { createMarkdownProcessor, parseFrontmatter, type AstroMarkdownOptions } from "@astrojs/markdown-remark";
import type { Nodes, Root } from "hast";
import type { VFile } from "vfile";
import { slug } from "github-slugger";
import remarkMdx from "remark-mdx";
import astro, { markdownOptions } from "../astro.config.ts";
import config from "../sorapaper.ts";
import { blogSchema, friendsSchema } from "../src/lib/content-schema.ts";
import { getAllCategories } from "../src/lib/categories.ts";
import { indexPostLinks } from "../src/lib/post-links.ts";
import { assertUniquePostRoutes, getHomePageCount, getPostSlug, getSeriesSlug, getTagSlug, type BlogPost } from "../src/lib/post-data.ts";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function readCollection<Name extends "blog" | "friends", Data>(
  root: string, name: Name, schema: { parse(value: unknown): Data }, errors: string[]
) {
  const directory = join(root, "src/content", name);
  const entries: { collection: Name; id: string; data: Data; content: string }[] = [];
  if (!statSync(directory, { throwIfNoEntry: false })) return entries;
  for (const file of readdirSync(directory, { recursive: true, encoding: "utf8" })) {
    if (!(name === "blog" ? /\.mdx?$/ : /\.md$/).test(file)) continue;
    const id = file.split(sep).join("/");
    try {
      const { frontmatter, content } = parseFrontmatter(readFileSync(join(directory, file), "utf8"));
      const data = schema.parse(frontmatter);
      entries.push({ collection: name, id, data, content });
    } catch (error) {
      errors.push(name + "/" + id + ": " + errorMessage(error));
    }
  }
  return entries;
}

function getRoutes(posts: BlogPost[], errors: string[]) {
  const routes = new Set(["/", "/about", "/archive", "/friends", "/tags", "/categories", "/series", "/rss.xml", "/sitemap-index.xml"]);
  try {
    for (const category of getAllCategories(posts)) routes.add("/categories/" + category.slug);
  } catch (error) {
    errors.push(errorMessage(error));
  }
  for (const lang of ["zh", "en"]) {
    const pages = getHomePageCount(posts.filter((post) => post.data.lang === lang).length);
    for (let page = 2; page <= pages; page++) routes.add("/page/" + page);
  }
  for (const post of posts) {
    const path = getPostSlug(post);
    routes.add("/posts/" + path);
    routes.add("/og/posts/" + path + ".png");
    routes.add("/og/posts/" + path + ".svg");
    for (const tag of post.data.tags) routes.add("/tags/" + getTagSlug(tag));
    if (post.data.series) routes.add("/series/" + getSeriesSlug(post.data.series));
  }
  return routes;
}

function isFile(path: string) {
  return statSync(path, { throwIfNoEntry: false })?.isFile();
}

export async function diagnose(root = process.cwd()) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const entries = readCollection(root, "blog", blogSchema, errors);
  // Match Astro glob IDs while retaining the source filename for diagnostics.
  for (const { id, data } of entries) {
    data.slug ??= id.replace(/\.mdx?$/, "").split("/").map((part) => slug(part)).join("/").replace(/\/index$/, "");
  }
  const published = entries.filter(({ data }) => !data.draft);
  try {
    assertUniquePostRoutes(published);
  } catch (error) {
    errors.push(errorMessage(error));
  }

  if (!astro.site || !URL.canParse(astro.site) || !/^https?:\/\//i.test(astro.site)) {
    errors.push("sorapaper.ts: site.url must be an absolute HTTP(S) URL.");
  } else if (new URL(astro.site).hostname === "example.com") {
    warnings.push("sorapaper.ts: replace the example.com site.url before publishing.");
  }
  const routes = getRoutes(published, errors);
  const base = astro.base === "/" ? "" : astro.base;
  function checkUrl(value: unknown, source: string, post?: BlogPost, image = false) {
    if (typeof value !== "string" || !value || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)) return;
    const origin = "https://sorapaper.local";
    const page = post ? "/posts/" + getPostSlug(post) + "/" : "/";
    try {
      let path = decodeURIComponent(new URL(value, origin + page).pathname);
      if (!image && routes.has(path.replace(/\/$/, "") || "/")) return;
      if (base && value.startsWith("/") && (path === base || path.startsWith(base + "/"))) path = path.slice(base.length) || "/";
      if (path.split(/[\\/]/).includes("..")) throw new Error("Invalid path");
      if (!image && routes.has(path.replace(/\/$/, "") || "/")) return;
      if (isFile(join(root, "public", path))) return;
      if (image && post && !value.startsWith("/") &&
          isFile(join(root, "src/content/blog", dirname(post.id), decodeURIComponent(value.split(/[?#]/)[0])))) return;
    } catch {
      // Bad URI escapes and inaccessible files are reported with their source below.
    }
    const problems = post?.data.draft ? warnings : errors;
    problems.push(source + ": missing local " + (image ? "asset " : "link ") + value);
  }

  checkUrl(config.site?.ogImage, "sorapaper.ts", undefined, true);
  checkUrl(config.author?.avatar, "sorapaper.ts", undefined, true);
  for (const link of config.author?.links ?? []) checkUrl(link.href, "sorapaper.ts");
  for (const friend of readCollection(root, "friends", friendsSchema, errors)) {
    checkUrl(friend.data.avatar, "friends/" + friend.id, undefined, true);
  }

  function inspect(node: Nodes, post: BlogPost) {
    if (!("children" in node)) return;
    if (node.type === "element") {
      const props = node.properties;
      if (props["data-encrypted-source"]) {
        if (props["data-encrypted-passphrase"]) warnings.push(post.id + ": inline encryption password in source.");
        return;
      }
      if (node.tagName === "a" && !props["data-wiki-link"]) checkUrl(props.href, post.id, post);
      if (node.tagName === "img") checkUrl(props.src, post.id, post, true);
      if (props["data-video-src"]) checkUrl(props["data-video-src"], post.id, post, true);
      if (node.tagName === "meting-js") checkUrl(props.cover, post.id, post, true);
    }
    node.children.forEach((child) => inspect(child, post));
  }

  // Inspect authored paths before encryption and check the plugin's missing-key fallback afterwards.
  const processorOptions: AstroMarkdownOptions = {
    ...markdownOptions,
    syntaxHighlight: false,
    rehypePlugins: [
      () => (tree: Root, file: VFile) => inspect(tree, file.data.astro?.frontmatter?.sourcePost),
      ...markdownOptions.rehypePlugins
    ]
  };
  const markdown = await createMarkdownProcessor(processorOptions);
  // Parse MDX syntax without evaluating author code or interpreting expression strings as links.
  const mdx = await createMarkdownProcessor({
    ...processorOptions,
    remarkPlugins: [remarkMdx, ...markdownOptions.remarkPlugins]
  });
  const documents = [];
  for (const post of entries) {
    const { data, id } = post;
    checkUrl(data.cover?.src, id, post, true);
    checkUrl(data.ogImage, id, post, true);
    for (const related of data.related ?? []) {
      if (!published.some((other) => other !== post && other.data.lang === data.lang && getPostSlug(other) === related)) {
        warnings.push(id + ": missing published related post in " + data.lang + ": " + related);
      }
    }
    try {
      const processor = id.endsWith(".mdx") ? mdx : markdown;
      const { code, metadata } = await processor.render(post.content, {
        fileURL: pathToFileURL(join(root, "src/content/blog", id)),
        frontmatter: { ...data, sourcePost: post }
      });
      documents.push({ post, headings: metadata.headings, remarkPluginFrontmatter: metadata.frontmatter });
      if (code.includes('class="encrypted-block is-unconfigured"')) {
        errors.push(id + ": missing passphrase for :::encrypted.");
      }
    } catch (error) {
      errors.push(id + ": " + errorMessage(error));
    }
  }
  const diagnostics = indexPostLinks(documents, astro.base);
  errors.push(...diagnostics.errors);
  warnings.push(...diagnostics.warnings);
  return { warnings, errors, count: entries.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { warnings, errors, count } = await diagnose();
  for (const warning of warnings) console.warn("WARN " + warning);
  for (const error of errors) console.error("ERROR " + error);
  console.log("Checked " + count + " posts, " + errors.length + " errors, " + warnings.length + " warnings.");
  if (errors.length) process.exitCode = 1;
}
