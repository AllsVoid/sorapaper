// An unlock can share its parent with older media or another unlocked block.
export function onArticleMedia<T extends HTMLElement>(selector: string, initialize: (element: T) => void) {
  const seen = new WeakSet<T>();

  function scan(root: ParentNode) {
    root.querySelectorAll<T>(selector).forEach((element) => {
      if (seen.has(element)) return;
      seen.add(element);
      initialize(element);
    });
  }

  scan(document);
  if (!document.querySelector("[data-encrypted-block]")) return;
  document.addEventListener("sorapaper:content-unlocked", (event) => {
    const root = event instanceof CustomEvent ? event.detail?.root : undefined;
    scan(root instanceof HTMLElement ? root : document);
  });
}

// Keep the original click target for taps on an image or link. Only swallow
// the synthetic click that follows a successful horizontal swipe.
export function onImageSwipe(surface: HTMLElement, move: (step: number) => void) {
  let start: PointerEvent | undefined;
  let suppressClick = false;

  surface.addEventListener("dragstart", (event) => event.preventDefault());
  surface.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary || !(event.target instanceof Element)) return;
    suppressClick = false;
    if (event.target.closest("[data-live-photo-frame]")) return;
    start = event;
    event.target.setPointerCapture(event.pointerId);
  });
  surface.addEventListener("pointercancel", (event) => {
    if (start?.pointerId === event.pointerId) start = undefined;
  });
  surface.addEventListener("pointerup", (event) => {
    if (!start || start.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    start = undefined;
    if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy)) return;
    suppressClick = true;
    move(dx > 0 ? -1 : 1);
  });
  surface.addEventListener("click", (event) => {
    if (!suppressClick || event.detail === 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    suppressClick = false;
  }, { capture: true });
}
