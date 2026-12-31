import { navRoutes, type NavigationItem, type SoraPaperThemeConfig, type SpacePage, type UiConfig } from "../config/types.ts";
import { localText } from "./space.ts";

export function getNavigation(items: NavigationItem[], space: SoraPaperThemeConfig["space"], ui: UiConfig) {
  const links: { zh: string; en: string; href: string; newTab?: boolean }[] = [];
  for (const item of items) {
    if (typeof item !== "string") {
      links.push({
        zh: localText(item.label, "zh"), en: localText(item.label, "en"), href: item.href, newTab: item.newTab
      });
    } else if (Object.hasOwn(navRoutes, item)) {
      const key = item as keyof typeof navRoutes;
      links.push({ zh: ui.zh.nav[key], en: ui.en.nav[key], href: navRoutes[key] });
    } else {
      const key = item as SpacePage;
      if (space[key]) links.push({ zh: ui.zh.space.labels[key], en: ui.en.space.labels[key], href: "/" + key + "/" });
    }
  }
  return links;
}
