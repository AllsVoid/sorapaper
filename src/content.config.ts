import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { blogSchema, friendsSchema } from "./lib/content-schema";

const blog = defineCollection({
  loader: glob({ base: "./src/content/blog", pattern: "**/*.{md,mdx}" }),
  schema: blogSchema
});

const friends = defineCollection({
  loader: glob({ base: "./src/content/friends", pattern: "**/*.md" }),
  schema: friendsSchema
});

export const collections = { blog, friends };
