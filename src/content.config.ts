import { defineCollection } from "astro:content";
import { glob, type Loader } from "astro/loaders";
import { themeConfig } from "./config/theme";
import type { SpaceCollection } from "./config/types";
import { blogSchema, collectionsSchema, friendsSchema, momentsSchema, photosSchema, projectsSchema } from "./lib/content-schema";
import { registerPostSlug } from "./lib/post-slug";

function contentLoader(name: "blog" | "friends" | SpaceCollection): Loader {
  return {
    name: "sorapaper-" + name,
    async load(context) {
      // Astro's glob loader returns early for an existing but empty directory.
      context.store.clear();
      if (name !== "blog" && name !== "friends" && !themeConfig.space[name]) return;

      const owners = new Map<string, string>();
      const loader = glob({
        base: "./src/content/" + name,
        pattern: name === "blog" ? "**/*.{md,mdx}" : "**/*.md",
        // Render with the current build's keys and propagate Markdown errors through Vite.
        deferRender: name === "blog" || name === "moments",
        generateId: name === "blog" ? ({ entry, data }) => registerPostSlug(owners, entry, data.slug) : undefined
      });
      // Release the old slug when the dev server observes a rename or deletion.
      const { store } = context;
      await loader.load({
        ...context,
        store: {
          ...store,
          delete(id) {
            owners.delete(id);
            return store.delete(id);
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
