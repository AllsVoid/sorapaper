import type { SoraPaperThemeConfig } from "../config/types.ts";

type Settings = SoraPaperThemeConfig["comments"];
export type CommentService = {
  [K in Exclude<Settings["provider"], "none">]: { provider: K } & Settings[K]
}[Exclude<Settings["provider"], "none">];

function isEndpoint(value: string) {
  if (!/^https:\/\/[^\s\\/?#]+(?:\/[^\s\\?#]*)?$/.test(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password;
}

// Only the active provider's public fields belong in the rendered page.
export function resolveComments(settings: Settings, enabled = true): CommentService | undefined {
  if (!enabled || settings.provider === "none") return;
  const { provider } = settings;
  if (provider === "giscus") {
    const { repo, repoId, category, categoryId } = settings.giscus;
    if (/^[\w.-]+\/[\w.-]+$/.test(repo) && repoId.trim() && category.trim() && categoryId.trim()) {
      return { provider, repo, repoId, category, categoryId };
    }
  } else if (provider === "twikoo") {
    const { envId } = settings.twikoo;
    if (isEndpoint(envId) || /^[a-z0-9][a-z0-9-]*$/i.test(envId)) return { provider, envId };
  } else if (provider === "waline") {
    const { serverURL } = settings.waline;
    if (isEndpoint(serverURL)) return { provider, serverURL };
  }
  console.warn("[SoraPaper] Invalid comments configuration in sorapaper.ts. Comments are disabled.");
}
