import { getCollection, render } from "astro:content";
import { themeConfig } from "@/config/theme";
import { defaultLocale, type Locale } from "@/i18n/config";

export async function getPublishedMoments() {
  return (await getCollection("moments", ({ data }) => !data.draft))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}

export async function getRecentMoments(locale: Locale) {
  const entries = (await getPublishedMoments())
    .filter(({ data }) => (data.lang ?? defaultLocale) === locale)
    .slice(0, themeConfig.home.momentsLimit);
  return Promise.all(entries.map(async entry => {
    const { id, data } = entry;
    const summary = data.summary ?? (await render(entry)).remarkPluginFrontmatter.sorapaperMomentSummary;
    return { id, date: data.date, title: summary || data.mood || data.tags.join(" · ") };
  }));
}
