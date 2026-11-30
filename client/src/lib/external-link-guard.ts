import { localHref, localeOf } from "./local-pages";

/**
 * User request: no link or control anywhere on the site may take the visitor
 * outside it - no external website, phone dialer (tel:), WhatsApp, e-mail
 * (mailto:) or app-store hand-off. Only same-origin pages stay active. An
 * external QIC address that has a local page is opened locally; every other
 * external address simply does nothing.
 */
const INERT_PROTOCOLS = new Set(["blob:", "data:", "javascript:", "about:"]);

export function externalUrl(
  href: string | URL | null | undefined,
  base = window.location.href
): URL | null {
  if (href === null || href === undefined || href === "") return null;
  let url: URL;
  try {
    url = new URL(String(href), base);
  } catch {
    return null;
  }
  if (INERT_PROTOCOLS.has(url.protocol)) return null;
  if (!["http:", "https:"].includes(url.protocol)) return url;
  return url.origin === window.location.origin ? null : url;
}

function anchorHref(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const anchor = target.closest("a[href], area[href]");
  if (!anchor) return null;
  if (anchor instanceof HTMLAnchorElement || anchor instanceof HTMLAreaElement)
    return anchor.href;
  const svgHref = (anchor as SVGAElement).href;
  return svgHref?.baseVal ?? anchor.getAttribute("href");
}

export function installExternalLinkGuard(
  navigate: (to: string) => void
): () => void {
  const localTarget = (url: URL): string | null =>
    ["http:", "https:"].includes(url.protocol)
      ? localHref(url.href, localeOf(window.location.pathname))
      : null;

  // Registered on window in the bubble phase so page routers that already
  // translated a link (and called preventDefault) keep working unchanged.
  const onClick = (event: MouseEvent): void => {
    if (event.defaultPrevented) return;
    const url = externalUrl(anchorHref(event.target));
    if (!url) return;
    event.preventDefault();
    const plain =
      event.type === "click" &&
      event.button === 0 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !event.altKey;
    const local = plain ? localTarget(url) : null;
    if (local) navigate(local);
  };

  const onSubmit = (event: SubmitEvent): void => {
    if (event.defaultPrevented) return;
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const submitter = event.submitter as
      | HTMLButtonElement
      | HTMLInputElement
      | null;
    const action = submitter?.hasAttribute("formaction")
      ? submitter.formAction
      : form.getAttribute("action")
        ? form.action
        : null;
    if (externalUrl(action)) event.preventDefault();
  };

  const originalOpen = window.open;
  const guardedOpen: typeof window.open = (url, target, features) => {
    const external = externalUrl(url ?? null);
    if (external) {
      const local = localTarget(external);
      if (local) navigate(local);
      return null;
    }
    return originalOpen.call(window, url, target, features);
  };
  window.open = guardedOpen;

  window.addEventListener("click", onClick);
  window.addEventListener("auxclick", onClick);
  window.addEventListener("submit", onSubmit);
  return () => {
    window.removeEventListener("click", onClick);
    window.removeEventListener("auxclick", onClick);
    window.removeEventListener("submit", onSubmit);
    if (window.open === guardedOpen) window.open = originalOpen;
  };
}
