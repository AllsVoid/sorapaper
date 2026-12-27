import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { createMarkdownProcessor, parseFrontmatter, type AstroMarkdownOptions } from "@astrojs/markdown-remark";
import type { Nodes, Root } from "hast";
import type { Nodes as MarkdownNode } from "mdast";
import type { VFile } from "vfile";
import remarkMdx from "remark-mdx";
import astro, { markdownOptions } from "../astro.config.ts";
import config from "../sorapaper.ts";
import { themeConfig } from "../src/config/theme.ts";
import type { SpaceCollection } from "../src/config/types.ts";
import { blogSchema, collectionsSchema, friendsSchema, momentsSchema, photosSchema, projectsSchema } from "../src/lib/content-schema.ts";
import { enabledPages, getAlbums } from "../src/lib/space.ts";
import { renderSidebarCard } from "../src/lib/sidebar-card.ts";
import { getAllCategories } from "../src/lib/categories.ts";
import { indexPostLinks } from "../src/lib/post-links.ts";
import { authoredPath } from "../src/lib/base-path.ts";
import { staticMdxPath } from "../src/lib/markdown/rehype-base-paths.ts";
import { resolvePostSlug } from "../src/lib/post-slug.ts";
import { assertUniquePostRoutes, getHomePageCount, getPostSlug, getSeriesSlug, getTagSlug, type BlogPost } from "../src/lib/post-data.ts";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function readCollection<Name extends "blog" | "friends" | SpaceCollection, Data>(
  root: string, name: Name, schema: { parse(value: unknown): Data }, errors: string[]
) {
  const directory = join(root, "src/content", name);
  const entries: { collection: Name; id: string; data: Data; content: string }[] = [];
  if (!statSync(directory, { throwIfNoEntry: false })) return entries;
  for (const file of readdirSync(directory, { recursive: true, encoding: "utf8" })) {
    if (!(name === "blog" ? /\.mdx?$/ : /\.md$/).test(file)) continue;
    const id = file.split(sep).join("/");
    if (id.split("/").some(part => part.startsWith("."))) continue;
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
    const pages = getHomePageCount(posts.filter((post) => post.data.lang === lang).length, themeConfig.home.postsPerPage);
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

export async function diagnose(root = process.cwd(), space = themeConfig.space) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const entries = readCollection(root, "blog", blogSchema, errors);
  // Match Astro glob IDs while retaining the source filename for diagnostics.
  for (const { id, data } of entries) {
    data.slug ??= resolvePostSlug(id);
  }
  const published = entries.filter(({ data }) => !data.draft);
  try {
    assertUniquePostRoutes(entries);
  } catch (error) {
    errors.push(errorMessage(error));
  }

  if (!astro.site || !URL.canParse(astro.site) || !/^https?:\/\//i.test(astro.site)) {
    errors.push("sorapaper.ts: site.url must be an absolute HTTP(S) URL.");
  } else if (new URL(astro.site).hostname === "example.com") {
    warnings.push("sorapaper.ts: replace the example.com site.url before publishing.");
  }
  const routes = getRoutes(published, errors);
  for (const page of enabledPages(space)) routes.add("/" + page);
  const photos = space.photos ? readCollection(root, "photos", photosSchema, errors) : [];
  const projects = space.projects ? readCollection(root, "projects", projectsSchema, errors) : [];
  const shelf = space.collections ? readCollection(root, "collections", collectionsSchema, errors) : [];
  const moments = space.moments ? readCollection(root, "moments", momentsSchema, errors) : [];
  if (space.photos) {
    try {
      for (const slug of getAlbums(photos).keys()) routes.add("/photos/" + slug);
    } catch (error) {
      errors.push(errorMessage(error));
    }
  }
  const base = astro.base === "/" ? "" : astro.base ?? "";
  type Source = BlogPost | typeof moments[number];
  function checkUrl(value: unknown, source: string, post?: Source, image = false) {
    if (typeof value !== "string" || !value || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)) return;
    const origin = "https://sorapaper.local";
    const page = !post ? "/" : post.collection === "moments" ? "/moments/" : "/posts/" + getPostSlug(post) + "/";
    try {
      const url = authoredPath(value, base, join(root, "public"));
      let path = new URL(url, origin + base + page).pathname;
      if (base && path !== base && !path.startsWith(base + "/")) throw new Error("Outside deployment base");
      path = decodeURIComponent(path.slice(base.length)) || "/";
      if (path.split(/[\\/]/).includes("..")) throw new Error("Invalid path");
      if (!image && routes.has(path.replace(/\/$/, "") || "/")) return;
      if (isFile(join(root, "public", path))) return;
      if (image && post && !value.startsWith("/") &&
          isFile(join(root, "src/content", post.collection, dirname(post.id), decodeURIComponent(value.split(/[?#]/)[0])))) return;
    } catch {
      // Bad URI escapes and inaccessible files are reported with their source below.
    }
    const problems = post?.data.draft ? warnings : errors;
    problems.push(source + ": missing local " + (image ? "asset " : "link ") + value);
  }

  checkUrl(config.site?.ogImage, "sorapaper.ts", undefined, true);
  checkUrl(config.author?.avatar, "sorapaper.ts", undefined, true);
  for (const link of config.author?.links ?? []) checkUrl(link.href, "sorapaper.ts");
  for (const item of themeConfig.navigation) {
    if (typeof item !== "string") checkUrl(item.href, "sorapaper.ts navigation");
  }
  for (const item of themeConfig.home.sidebar) {
    if (typeof item === "string") continue;
    for (const text of typeof item.markdown === "string" ? [item.markdown] : Object.values(item.markdown)) {
      try {
        const { links } = await renderSidebarCard(text, base);
        for (const href of links) checkUrl(href, "sorapaper.ts home.sidebar");
      } catch (error) {
        errors.push("sorapaper.ts: " + errorMessage(error));
      }
    }
  }
  for (const friend of readCollection(root, "friends", friendsSchema, errors)) {
    checkUrl(friend.data.avatar, "friends/" + friend.id, undefined, true);
  }

  for (const { id, data } of photos) {
    if (data.draft) continue;
    checkUrl(data.src, "photos/" + id, undefined, true);
    checkUrl(data.live, "photos/" + id, undefined, true);
  }
  for (const item of [...projects, ...shelf]) {
    if (item.data.draft) continue;
    const source = item.collection + "/" + item.id;
    checkUrl(item.data.cover, source, undefined, true);
    if (item.collection === "projects") checkUrl(item.data.demo, source);
    for (const related of item.data.related) {
      if (!published.some((post) => getPostSlug(post) === related)) {
        warnings.push(source + ": missing published related post: " + related);
      }
    }
  }

  function inspect(node: Nodes, post: Source) {
    if (!("children" in node)) return;
    if (node.type === "element") {
      const props = node.properties;
      if (props["data-encrypted-source"]) {
        if (props["data-encrypted-passphrase"]) warnings.push(post.id + ": inline encryption password in source.");
        return;
      }
      if (node.tagName === "a" && (post.collection === "moments" || !props["data-wiki-link"])) checkUrl(props.href, post.id, post);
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
  // The Markdown processor flattens JSX to divs, so inspect literals before conversion to HAST.
  function inspectMdx(node: MarkdownNode, post: Source) {
    if (node.type === "containerDirective" && node.name === "encrypted") return;
    if (node.type === "mdxJsxTextElement" || node.type === "mdxJsxFlowElement") {
      const attr = staticMdxPath(node);
      if (attr) checkUrl(attr.value, post.id, post, attr.name === "src");
    }
    if ("children" in node) node.children.forEach(child => inspectMdx(child, post));
  }
  const mdx = await createMarkdownProcessor({
    ...processorOptions,
    remarkPlugins: [remarkMdx, ...markdownOptions.remarkPlugins,
      () => (tree: MarkdownNode, file: VFile) => inspectMdx(tree, file.data.astro?.frontmatter?.sourcePost)]
  });
  const documents = [];
  for (const post of [...entries, ...moments]) {
    const { data, id } = post;
    if (post.collection === "blog") {
      checkUrl(post.data.cover?.src, id, post, true);
      checkUrl(post.data.ogImage, id, post, true);
      for (const related of post.data.related ?? []) {
        if (!published.some((other) => other !== post && other.data.lang === data.lang && getPostSlug(other) === related)) {
          warnings.push(id + ": missing published related post in " + data.lang + ": " + related);
        }
      }
    }
    try {
      const processor = id.endsWith(".mdx") ? mdx : markdown;
      const { code, metadata } = await processor.render(post.content, {
        fileURL: pathToFileURL(join(root, "src/content", post.collection, id)),
        frontmatter: { ...data, sourcePost: post }
      });
      if (post.collection === "blog") {
        documents.push({ post, headings: metadata.headings, remarkPluginFrontmatter: metadata.frontmatter });
      }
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
