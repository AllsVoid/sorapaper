// APlayer assigns both fields to innerHTML when switching tracks.
function trackText(value: unknown) {
  return typeof value === "string" ? value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;") : "";
}

function remoteUrl(value: unknown) {
  if (typeof value !== "string" || !URL.canParse(value)) return;
  const url = new URL(value);
  if (url.protocol === "https:" || url.protocol === "http:") return url.href;
}

export async function loadTracks(element: HTMLElement) {
  const url = element.getAttribute("url");
  if (url) {
    const lrc = element.getAttribute("lyric")?.trim();
    return {
      audio: [{
        url, lrc, cover: element.getAttribute("cover"),
        name: trackText(element.getAttribute("name")),
        artist: trackText(element.getAttribute("artist"))
      }],
      lrcType: lrc ? 1 : 0
    };
  }

  const api = (window as Window & { meting_api?: string }).meting_api
    ?? "https://api.i-meto.com/meting/api?server=:server&type=:type&id=:id&r=:r";
  const endpoint = api.replace(/:(server|type|id|r)\b/g, (_, key: string) =>
    key === "r" ? String(Math.random()) : encodeURIComponent(element.getAttribute(key) ?? ""));
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Music service unavailable");
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error("Invalid track list");
  const audio = data.flatMap(item => {
    const url = remoteUrl(item?.url);
    return url ? [{
      url, name: trackText(item.name || item.title), artist: trackText(item.artist || item.author),
      cover: remoteUrl(item.cover || item.pic), lrc: remoteUrl(item.lrc)
    }] : [];
  });
  if (!audio.length) throw new Error("Empty track list");
  return { audio, lrcType: audio.every(track => track.lrc) ? 3 : 0 };
}
