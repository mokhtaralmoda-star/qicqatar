export type StyledPageLoad = {
  ready: Promise<string>;
  release: () => void;
};

/**
 * Load page markup and its scoped CSS in parallel, but reveal neither an
 * unstyled page nor a stale navigation. The caller owns the mounted lifetime.
 */
export function loadStyledPage(
  loadMarkup: () => Promise<string>,
  stylesheetHref?: string,
  attributes: Record<string, string> = {}
): StyledPageLoad {
  let stylesheet: HTMLLinkElement | null = null;
  let released = false;
  let cancelStylesheet = () => {};

  const styleReady = stylesheetHref
    ? new Promise<void>((resolve, reject) => {
        stylesheet = document.createElement("link");
        const link = stylesheet;
        let settled = false;
        const settle = (error?: Error) => {
          if (settled) return;
          settled = true;
          link.removeEventListener("load", loaded);
          link.removeEventListener("error", failed);
          if (error) reject(error);
          else resolve();
        };
        const loaded = () => settle();
        const failed = () =>
          settle(new Error("Page stylesheet failed to load"));
        cancelStylesheet = () =>
          settle(new DOMException("Page navigation canceled", "AbortError"));

        link.rel = "stylesheet";
        link.href = stylesheetHref;
        Object.entries(attributes).forEach(([name, value]) =>
          link.setAttribute(name, value)
        );
        // Even cache hits must observe the load event, so subscribe first.
        link.addEventListener("load", loaded);
        link.addEventListener("error", failed);
        document.head.appendChild(link);
      })
    : Promise.resolve();

  const release = () => {
    if (released) return;
    released = true;
    cancelStylesheet();
    stylesheet?.remove();
  };
  const ready = Promise.all([Promise.resolve().then(loadMarkup), styleReady])
    .then(([html]) => html)
    .catch(error => {
      release();
      throw error;
    });

  return { ready, release };
}
