import { percentage, readingRange, readProgress, savePosition } from "./reading-progress.ts";

export function trackReading(prompt: HTMLElement, content: HTMLElement) {
  const key = prompt.dataset.readingProgress!;
  const path = prompt.dataset.path!;
  const previous = readProgress(key).find(item => item.path === path);
  const url = new URL(window.location.href);
  const resume = url.searchParams.get("resume") === "1";
  if (resume) {
    url.searchParams.delete("resume");
    try {
      window.history.replaceState(window.history.state, "", url);
    } catch { /* Sandboxed previews may block history updates. */ }
  }

  const measure = () => readingRange(content.getBoundingClientRect(), window.scrollY, window.innerHeight);
  if (previous && !url.hash) {
    const restore = () => {
      prompt.hidden = true;
      const { start, length } = measure();
      window.scrollTo({ top: start + previous.ratio * length, behavior: "instant" });
    };
    if (resume) {
      // Wait for fonts and images without interrupting a reader who has already moved.
      const onLoad = () => {
        if (!window.location.hash && !window.scrollY) restore();
      };
      if (document.readyState === "complete") onLoad();
      else window.addEventListener("load", onLoad, { once: true });
    } else {
      prompt.querySelector("span")!.textContent = percentage(previous.ratio);
      prompt.querySelector("[data-restore]")!.addEventListener("click", restore);
      prompt.querySelector("[data-dismiss]")!.addEventListener("click", () => { prompt.hidden = true; });
      prompt.hidden = false;
    }
  }

  let timer: number | undefined;
  function flush() {
    if (timer === undefined) return;
    window.clearTimeout(timer);
    timer = undefined;
    const { start, length, complete } = measure();
    if (!complete && !length) return;
    const ratio = complete ? 1 : (window.scrollY - start) / length;
    if (!prompt.hidden && previous && ratio < previous.ratio) return;
    if (complete) prompt.hidden = true;
    savePosition(key, path, ratio);
  }

  // Save a pending manual scroll before Tab moves focus and scrolls the page.
  let ignoreScroll = Boolean(url.hash);
  window.addEventListener("keydown", event => {
    if (event.key === "Tab") flush();
    ignoreScroll = event.key === "Tab";
  });
  for (const event of ["wheel", "touchmove", "pointerdown"]) {
    window.addEventListener(event, () => { ignoreScroll = false; }, { passive: true });
  }

  document.addEventListener("scroll", () => {
    if (ignoreScroll) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(flush, 350);
  }, { passive: true });
  window.addEventListener("pagehide", flush);
  window.addEventListener("storage", event => {
    if ((event.key === key || event.key === null) && !event.newValue) {
      window.clearTimeout(timer);
      timer = undefined;
      prompt.hidden = true;
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flush();
  });
}
