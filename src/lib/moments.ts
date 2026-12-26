import { getCollection } from "astro:content";

export async function getPublishedMoments() {
  return (await getCollection("moments", ({ data }) => !data.draft))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}
