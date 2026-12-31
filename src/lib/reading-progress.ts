import type { Locale } from "../i18n/config";

type Position = { path: string; ratio: number };
const limit = 20;

export function progressKey(base: string, locale: Locale) {
  return `sorapaper:reading:${locale}:${base || "/"}`;
}

export function readProgress(key: string): Position[] {
  try {
    const data = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.slice(0, limit)
      .filter(item => typeof item?.path === "string" && Number.isFinite(item.ratio) && item.ratio > 0 && item.ratio < 1)
      .map(({ path, ratio }) => ({ path, ratio }));
  } catch {
    return [];
  }
}

export function writeProgress(key: string, entries: Position[]) {
  try {
    if (entries.length) window.localStorage.setItem(key, JSON.stringify(entries.slice(0, limit)));
    else window.localStorage.removeItem(key);
  } catch {
    // Storage can be blocked or full.
  }
}

export function savePosition(key: string, path: string, ratio: number) {
  if (!Number.isFinite(ratio) || ratio <= 0) return;
  const history = readProgress(key);
  const entries = history.filter(item => item.path !== path);
  if (ratio < 1) entries.unshift({ path, ratio });
  else if (entries.length === history.length) return;
  writeProgress(key, entries);
}

export function latestPosition(key: string, published: Map<string, string>) {
  const entries = readProgress(key);
  const current = entries.filter(item => published.has(item.path));
  if (entries.length !== current.length) writeProgress(key, current);
  const latest = current[0];
  if (latest) return { ...latest, title: published.get(latest.path) };
}

export function percentage(ratio: number) {
  return `${Math.min(99, Math.max(1, Math.round(ratio * 100)))}%`;
}

// Keep the first lines below the sticky header. Navigation and related posts do not count.
export function readingRange(rect: Pick<DOMRect, "top" | "bottom">, scroll: number, viewport: number) {
  const start = Math.max(0, scroll + rect.top - viewport * 0.2);
  const end = scroll + rect.bottom - viewport;
  return { start, length: Math.max(0, end - start), complete: rect.bottom <= viewport + 1 };
}
