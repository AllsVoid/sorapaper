import type { CommentService } from "./comments.ts";

const twikoo = "https://cdn.jsdelivr.net/npm/twikoo@2.0.22/dist/";
const waline = "https://cdn.jsdelivr.net/npm/@waline/client@3.18.0/dist/";
const giscus = "https://giscus.app";
const timeoutMs = 15000;

function loadAsset(asset: HTMLScriptElement | HTMLLinkElement) {
  return new Promise<void>((resolve, reject) => {
    function fail() {
      clearTimeout(timeout);
      asset.remove();
      reject(new Error("Comment resource unavailable"));
    }
    const timeout = setTimeout(fail, timeoutMs);
    asset.crossOrigin = "anonymous";
    asset.referrerPolicy = "no-referrer";
    asset.onerror = fail;
    asset.onload = () => {
      clearTimeout(timeout);
      resolve();
    };
    document.head.append(asset);
  });
}

function theme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

async function connectGiscus(frame: HTMLIFrameElement) {
  await new Promise<void>((resolve, reject) => {
    function finish(ready: boolean) {
      clearTimeout(timeout);
      window.removeEventListener("message", onMessage);
      if (ready) resolve();
      else reject(new Error("Giscus unavailable"));
    }
    function onMessage(event: MessageEvent) {
      if (event.origin !== giscus || !event.source || event.source !== frame.contentWindow) return;
      const message = event.data?.giscus;
      const error = message?.error;
      if (typeof error === "string") {
        // client.js can clear a stale session and reload this frame within the original timeout.
        if (/Bad credentials|Invalid state value|State has expired/.test(error)) return;
        // Missing discussions and anonymous rate limits still offer a comment or sign-in form.
        const canSignIn = error.includes("API rate limit exceeded") && error.includes("Sign in to increase the rate limit");
        finish(error.includes("Discussion not found") || canSignIn);
      } else if (typeof message?.discussion?.id === "string" && message.discussion.id) finish(true);
    }
    const timeout = setTimeout(() => finish(false), timeoutMs);
    window.addEventListener("message", onMessage);
  });

  const syncTheme = () => frame.contentWindow?.postMessage({
    giscus: { setConfig: { theme: theme(), emitMetadata: false } }
  }, giscus);
  syncTheme();
  frame.addEventListener("load", syncTheme);
  new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

async function mount(service: CommentService, container: HTMLElement, path: string, locale: string) {
  const script = document.createElement("script");
  const options = { el: "#" + container.id, path, lang: locale === "zh" ? "zh-CN" : "en" };
  const clients = window as Window & {
    twikoo?: { init(config: typeof options & { envId: string }): Promise<void> };
    Waline?: { init(config: typeof options & { serverURL: string; dark: string; emoji: false }): unknown };
  };

  if (service.provider === "giscus") {
    const { repo, repoId, category, categoryId } = service;
    script.src = giscus + "/client.js";
    Object.assign(script.dataset, {
      repo, repoId, category, categoryId, mapping: "specific", term: path, strict: "1",
      lang: options.lang, theme: theme(), emitMetadata: "1"
    });
    await loadAsset(script);
    script.remove();
    const frame = container.querySelector<HTMLIFrameElement>("iframe.giscus-frame");
    if (!frame) throw new Error("Giscus did not initialize");
    return frame;
  } else if (service.provider === "twikoo") {
    const cloud = !service.envId.startsWith("https://");
    script.src = twikoo + (cloud ? "twikoo.all.min.js" : "twikoo.min.js");
    script.integrity = cloud
      ? "sha384-966aTSoX+J7GFf8VayD+giHJOMxMjkFKsLzML4lS7GUnrve5WQw4D55kUlAejHfB"
      : "sha384-NCtrL87+SENINGUsdONIk9a2+s32kHrXeoMGl3My6cbZBBBwJU+unq1pvZaNhMqc";
    await loadAsset(script);
    await clients.twikoo!.init({ ...options, envId: service.envId });
  } else if (service.provider === "waline") {
    script.src = waline + "waline.umd.js";
    script.integrity = "sha384-HJk6ZnhGdtFHB5YGG3EN7jILVvMsH8vpcr8u4FJOsTr2/pZ4TSWwYLCbDqmy17ND";
    await loadAsset(script);
    const styles = document.createElement("link");
    styles.rel = "stylesheet";
    styles.href = waline + "waline.css";
    styles.integrity = "sha384-yesRabmiuGv/Z3xiBjuxYToC8f1QseUDH2GEdJykIhdAStzw9yoOslJYv4Vo6PxP";
    await loadAsset(styles);
    await clients.Waline!.init({
      ...options, serverURL: service.serverURL, dark: 'html[data-theme="dark"]', emoji: false
    });
  }
}

export function setupComments(section: HTMLElement) {
  const button = section.querySelector("button")!;
  const status = section.querySelector<HTMLElement>('[role="status"]')!;
  const container = section.querySelector<HTMLElement>("#sorapaper-comments")!;
  let frame: HTMLIFrameElement | undefined;
  section.hidden = false;
  button.addEventListener("click", async () => {
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = status.dataset.loading!;
    try {
      // Reattaching reloads the widget without registering another client.js message listener.
      if (frame) container.append(frame);
      else frame = await mount(JSON.parse(section.dataset.comments!), container, section.dataset.path!, section.lang);
      if (frame) await connectGiscus(frame);
      status.textContent = "";
      button.hidden = true;
    } catch {
      container.replaceChildren();
      status.textContent = status.dataset.error!;
      button.textContent = button.dataset.retry!;
      button.disabled = false;
    }
  });
}
