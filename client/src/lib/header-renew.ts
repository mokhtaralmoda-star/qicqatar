/**
 * Header "Renew policy" / «تجديد التأمين» button: on every page it opens the
 * local car insurance page (user request). Pages that already handle the click
 * (e.g. Home via data-qic-action="renew") call preventDefault first, so this
 * bubble-phase fallback skips them and only covers headers without a handler
 * (such as the preserved Life Classic header).
 */
export const HEADER_RENEW_SELECTOR =
  ".nav-renew-btn, [data-test='renew-header'], [data-qic-action='renew']";

export function renewTargetPath(pathname: string): string {
  const locale = pathname.split("/")[1] === "en" ? "en" : "ar";
  return `/${locale}/car-insurance`;
}

export function installHeaderRenewRedirect(
  navigate: (to: string) => void
): () => void {
  if (typeof window === "undefined") return () => undefined;
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest(HEADER_RENEW_SELECTOR);
    if (!trigger) return;
    event.preventDefault();
    navigate(renewTargetPath(window.location.pathname));
  };
  window.addEventListener("click", onClick);
  return () => window.removeEventListener("click", onClick);
}
