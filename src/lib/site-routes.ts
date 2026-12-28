import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { parseFrontmatter } from "@astrojs/markdown-remark";
import { themeConfig } from "../config/theme.ts";
import type { SpaceCollection } from "../config/types.ts";
import { blogSchema, photosSchema } from "./content-schema.ts";
import { enabledPages, getAlbums } from "./space.ts";
import { getAllCategories } from "./categories.ts";
import { isContentFile, resolvePostSlug } from "./post-slug.ts";
import { getHomePageCount, getPostSlug, getSeriesSlug, getTagSlug, type BlogPost } from "./post-data.ts";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export function readCollection<Name extends "blog" | "friends" | SpaceCollection, Data>(
  root: string, name: Name, schema: { parse(value: unknown): Data }, errors: string[]
) {
  const directory = join(root, "src/content", name);
  const entries: { collection: Name; id: string; data: Data; content: string }[] = [];
  if (!statSync(directory, { throwIfNoEntry: false })) return entries;
  for (const file of readdirSync(directory, { recursive: true, encoding: "utf8" })) {
    const id = file.split(sep).join("/");
    if (!isContentFile(id, name === "blog")) continue;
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

export function getRouteData(root: string, space = themeConfig.space, errors: string[] = []) {
  const entries = readCollection(root, "blog", blogSchema, errors);
  // Match Astro glob IDs while retaining the source filename for diagnostics.
  for (const { id, data } of entries) {
    data.slug ??= resolvePostSlug(id);
  }
  const published = entries.filter(({ data }) => !data.draft);
  const routes = getRoutes(published, errors);
  for (const page of enabledPages(space)) routes.add("/" + page);
  const photos = space.photos ? readCollection(root, "photos", photosSchema, errors) : [];
  if (space.photos) {
    try {
      for (const slug of getAlbums(photos).keys()) routes.add("/photos/" + slug);
    } catch (error) {
      errors.push(errorMessage(error));
    }
  }
  return { entries, published, photos, routes };
}
