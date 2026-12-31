import type { AstroIntegration } from "astro";
import { createIndex } from "pagefind";
import { getPostSlug } from "./post-data.ts";
import { getRouteData } from "./site-routes.ts";

async function buildIndex(root: string, origin: string) {
  const { index, errors } = await createIndex();
  if (!index) throw new Error(errors.join("\n"));
  try {
    // Use the same rendered HTML and Pagefind exclusions as the production build.
    for (const post of getRouteData(root).published) {
      const url = "/posts/" + getPostSlug(post) + "/";
      const response = await fetch(origin + url, { redirect: "error" });
      if (!response.ok) throw new Error(`Cannot index ${url} (HTTP ${response.status})`);
      const result = await index.addHTMLFile({ url, content: await response.text() });
      if (result.errors.length) throw new Error(result.errors.join("\n"));
    }
    const bundle = await index.getFiles();
    if (bundle.errors.length) throw new Error(bundle.errors.join("\n"));
    return new Map(bundle.files.map(file => [file.path, file.content]));
  } finally {
    await index.deleteIndex();
  }
}

export function devPagefind(base: string): AstroIntegration {
  return {
    name: "sorapaper-dev-pagefind",
    hooks: {
      "astro:server:setup"({ server }) {
        let pending: ReturnType<typeof buildIndex> | undefined;
        server.watcher.on("all", (_, path) => {
          if (/\.(?:mdx?|astro|ts)$/.test(path)) pending = undefined;
        });

        // Astro strips site.base before this middleware runs.
        server.middlewares.use("/pagefind", async (request, response, next) => {
          if (request.method !== "GET" && request.method !== "HEAD") return next();
          const name = request.url?.slice(1).split("?")[0];
          if (!name) return next();
          // Only request posts from this server, never from an incoming Host header.
          const { localAddress, localPort } = request.socket;
          if (!localAddress || !localPort) return next();
          const host = localAddress.includes(":") ? `[${localAddress}]` : localAddress;
          const protocol = server.config.server.https ? "https" : "http";
          const origin = `${protocol}://${host}:${localPort}${base === "/" ? "" : base}`;
          const current = pending ??= buildIndex(server.config.root, origin);
          try {
            const asset = (await current).get(name);
            if (!asset) return next();
            response.setHeader("Cache-Control", "no-store");
            response.setHeader("Content-Type", name.endsWith(".js") ? "text/javascript" :
              name.endsWith(".json") ? "application/json" : "application/octet-stream");
            response.end(asset);
          } catch (error) {
            if (pending === current) pending = undefined;
            next(error);
          }
        });
      }
    }
  };
}
