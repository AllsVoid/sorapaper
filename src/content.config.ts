import { defineCollection } from "astro:content";
import { glob, type Loader } from "astro/loaders";
import { themeConfig } from "./config/theme";
import type { SpaceCollection } from "./config/types";
import { blogSchema, collectionsSchema, friendsSchema, momentsSchema, photosSchema, projectsSchema } from "./lib/content-schema";
import { assertPostSlugAvailable, resolvePostSlug } from "./lib/post-slug";

function contentLoader(name: "blog" | "friends" | SpaceCollection): Loader {
  return {
    name: "sorapaper-" + name,
    async load(context) {
      // Astro's glob loader returns early for an existing but empty directory.
      context.store.clear();
      if (name !== "blog" && name !== "friends" && !themeConfig.space[name]) return;

      const { store } = context;
      const base = "src/content/" + name;
      const loader = glob({
        base: "./" + base,
        pattern: name === "blog" ? "**/*.{md,mdx}" : "**/*.md",
        // Render with the current build's keys and propagate Markdown errors through Vite.
        deferRender: name === "blog" || name === "moments",
        generateId: name === "blog" ? ({ entry, data }) => {
          const id = resolvePostSlug(entry, data.slug);
          // Check before Astro's digest shortcut. Only stored entries own a slug.
          assertPostSlugAvailable(id, base + "/" + entry, store.get(id)?.filePath);
          return id;
        } : undefined
      });
      await loader.load({
        ...context,
        store: {
          ...store,
          set(entry) {
            // Another file can finish validation while this one is being parsed.
            if (name === "blog" && entry.filePath) {
              assertPostSlugAvailable(entry.id, entry.filePath, store.get(entry.id)?.filePath);
            }
            // Keep draft metadata and IDs, but omit the body module from Vite's build.
            return store.set(entry.data.draft === true ? { ...entry, deferredRender: false } : entry);
          }
        }
      });
    }
  };
}

const blog = defineCollection({
  loader: contentLoader("blog"),
  schema: blogSchema
});

const friends = defineCollection({
  loader: contentLoader("friends"),
  schema: friendsSchema
});

const moments = defineCollection({
  loader: contentLoader("moments"),
  schema: momentsSchema
});
const photos = defineCollection({
  loader: contentLoader("photos"),
  schema: photosSchema
});
const projects = defineCollection({
  loader: contentLoader("projects"),
  schema: projectsSchema
});
const shelf = defineCollection({
  loader: contentLoader("collections"),
  schema: collectionsSchema
});

export const collections = { blog, friends, moments, photos, projects, collections: shelf };
