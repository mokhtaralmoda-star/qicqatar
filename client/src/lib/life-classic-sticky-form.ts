/** Public source: D3KWQXgO.js; Teleport switches the same form between two targets. */
export const LIFE_CLASSIC_STICKY_BREAKPOINT = 1087;
export const LIFE_CLASSIC_SCROLL_THRESHOLD = 0.1;

export function lifeClassicFormIsSticky(
  width: number,
  scrollY: number
): boolean {
  return (
    width > LIFE_CLASSIC_STICKY_BREAKPOINT &&
    scrollY >= LIFE_CLASSIC_SCROLL_THRESHOLD
  );
}

const installed = new WeakMap<HTMLElement, () => void>();

/** Move the existing form node, not a clone: field owners and local edits survive scrolling. */
export function installLifeClassicStickyForm(root: HTMLElement): () => void {
  installed.get(root)?.();
  const heroTarget = root.querySelector<HTMLElement>(
    ".offer-life-classic__form"
  );
  const rail = root.querySelector<HTMLElement>(".main__form");
  const stickyTarget = rail?.firstElementChild as HTMLElement | null;
  const form = heroTarget?.querySelector<HTMLElement>(".form-wrapper");
  const view = root.ownerDocument.defaultView;
  if (!heroTarget || !stickyTarget || !form || !view) return () => {};

  const originalNext = form.nextSibling;
  const heroClass = heroTarget.className;
  const stickyClass = stickyTarget.className;
  const oldMode = form.getAttribute("data-life-classic-form-mode");
  let cleaned = false;

  const update = () => {
    if (cleaned) return;
    const scrolled = view.scrollY >= LIFE_CLASSIC_SCROLL_THRESHOLD;
    const useRail = lifeClassicFormIsSticky(view.innerWidth, view.scrollY);
    heroTarget.classList.toggle("offer-life-classic__form", !useRail);
    stickyTarget.classList.toggle("main__form-wrapper", scrolled);
    const target = useRail ? stickyTarget : heroTarget;
    if (form.parentElement !== target) target.append(form);
    form.setAttribute(
      "data-life-classic-form-mode",
      useRail ? "sticky" : "hero"
    );
  };

  view.addEventListener("scroll", update, { passive: true });
  view.addEventListener("resize", update);
  update();

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    view.removeEventListener("scroll", update);
    view.removeEventListener("resize", update);
    heroTarget.insertBefore(
      form,
      originalNext?.parentNode === heroTarget ? originalNext : null
    );
    heroTarget.className = heroClass;
    stickyTarget.className = stickyClass;
    if (oldMode === null) form.removeAttribute("data-life-classic-form-mode");
    else form.setAttribute("data-life-classic-form-mode", oldMode);
    if (installed.get(root) === cleanup) installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
