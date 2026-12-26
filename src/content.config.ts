import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { themeConfig } from "./config/theme";
import type { SpaceCollection } from "./config/types";
import { blogSchema, collectionsSchema, friendsSchema, momentsSchema, photosSchema, projectsSchema } from "./lib/content-schema";

const blog = defineCollection({
  loader: glob({ base: "./src/content/blog", pattern: "**/*.{md,mdx}" }),
  schema: blogSchema
});

const friends = defineCollection({
  loader: glob({ base: "./src/content/friends", pattern: "**/*.md" }),
  schema: friendsSchema
});

function spaceLoader(name: SpaceCollection) {
  return themeConfig.space[name] ? glob({ base: "./src/content/" + name, pattern: "**/*.md" }) : async () => [];
}

const moments = defineCollection({
  loader: spaceLoader("moments"),
  schema: momentsSchema
});
const photos = defineCollection({
  loader: spaceLoader("photos"),
  schema: photosSchema
});
const projects = defineCollection({
  loader: spaceLoader("projects"),
  schema: projectsSchema
});
const shelf = defineCollection({
  loader: spaceLoader("collections"),
  schema: collectionsSchema
});

export const collections = { blog, friends, moments, photos, projects, collections: shelf };
