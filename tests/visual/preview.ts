import { preview } from "astro";
import { fileURLToPath } from "node:url";

export default async function startPreview() {
  const server = await preview({
    root: fileURLToPath(new URL("../../", import.meta.url)),
    server: { host: "127.0.0.1", port: 0 }
  });
  process.env.VISUAL_BASE_URL = `http://127.0.0.1:${server.port}`;
  return () => server.stop();
}
