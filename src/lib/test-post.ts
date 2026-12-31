import { blogSchema } from "./content-schema.ts";
import type { BlogPost } from "./post-data.ts";

export function testPost(id: string, fields: Partial<BlogPost["data"]> = {}): BlogPost {
  const data = blogSchema.parse({
    title: id, description: "", pubDate: "2026-01-01", lang: "zh", category: "", ...fields
  });
  return { id, collection: "blog", data };
}
