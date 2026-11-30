import type { TravelLocale, TravelTripType } from "./travel";

export const TRAVEL_SIDEBAR_MIN_WIDTH = 1170;
export const TRAVEL_SCROLL_THRESHOLD = 600;

export function travelScrollState(scrollY: number, width: number) {
  return {
    sidebar:
      scrollY > TRAVEL_SCROLL_THRESHOLD && width >= TRAVEL_SIDEBAR_MIN_WIDTH,
    compactHeader: scrollY > TRAVEL_SCROLL_THRESHOLD,
    leavingHeader: scrollY > 200 && scrollY < TRAVEL_SCROLL_THRESHOLD,
  };
}

export function syncTravelSidebarTabs(
  scope: HTMLElement,
  locale: TravelLocale,
  selected: TravelTripType,
  maximumDays: number
): void {
  scope
    .querySelectorAll<HTMLButtonElement>("[data-local-travel-trip-type]")
    .forEach(button => {
      const type = button.dataset.localTravelTripType;
      button.classList.toggle("ds-tab--active", type === selected);
      button.setAttribute("aria-selected", String(type === selected));
      const caption = button.querySelector(".ds-tab__caption");
      if (caption)
        caption.textContent =
          type === "single"
            ? locale === "ar"
              ? `تصل إلى ${maximumDays} ${maximumDays === 90 ? "يوما" : "يوم"}`
              : `Up to ${maximumDays} days`
            : locale === "ar"
              ? "خلال السنة"
              : "Within a year";
    });
}

/** The source teleports one form; keeping that same node preserves every local control. */
export function installTravelScrollLayout(
  root: HTMLElement,
  scope: HTMLElement,
  locale: TravelLocale,
  onLayoutChange: () => void
): () => void {
  const view = scope.ownerDocument.defaultView;
  const form = scope.querySelector<HTMLElement>(".travel-form.position_top");
  const side = scope.querySelector<HTMLElement>("#side-travel-form");
  const grid = form?.querySelector<HTMLElement>(".grid-list-small");
  if (!view || !form?.parentNode || !side || !grid) return () => {};
  const document = scope.ownerDocument;
  const anchor = document.createComment("local travel form origin");
  form.parentNode.insertBefore(anchor, form);
  const originalFormClass = form.getAttribute("class");
  const originalSideClass = side.getAttribute("class");
  const originalScopeStyle = scope.getAttribute("style");
  // Prevent browser scroll anchoring from fighting the source's collapsing hero.
  scope.style.overflowAnchor = "none";
  const range = form.querySelector<HTMLElement>(
    ".ds-input-date__trigger-range"
  );
  const originalRangeStyle = range?.getAttribute("style") ?? null;
  const wrapper = document.createElement("div");
  wrapper.className = "main__form-wrapper";
  wrapper.setAttribute("data-v-4a58cd1a", "");
  wrapper.hidden = true;
  const heading = document.createElement("h3");
  heading.setAttribute("data-v-4a58cd1a", "");
  heading.textContent =
    scope.querySelector(".offer-travel h1")?.textContent ?? "";
  wrapper.appendChild(heading);
  side.appendChild(wrapper);

  const tabs = document.createElement("div");
  tabs.className = "ds-base-tabs ds-base-tabs--medium ds-base-tabs--solid";
  tabs.setAttribute("data-v-862e6241", "");
  tabs.setAttribute("data-v-1d5c8edd", "");
  tabs.setAttribute("role", "tablist");
  (["single", "multi"] as const).forEach((type, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ds-tab ds-tab--solid ds-tab--medium";
    button.setAttribute("data-v-862e6241", "");
    button.dataset.test = `TabQC-${index}`;
    button.dataset.localTravelTripType = type;
    button.setAttribute("role", "tab");
    const content = document.createElement("div");
    content.className = "ds-tab__content";
    const label = document.createElement("span");
    label.className = "ds-tab__label text-medium";
    label.textContent =
      locale === "ar"
        ? type === "single"
          ? "رحلة واحدة"
          : "رحلات متعددة"
        : type === "single"
          ? "Single trip"
          : "Multi-trip";
    const caption = document.createElement("span");
    caption.className = "caption-regular ds-tab__caption";
    content.append(label, caption);
    button.appendChild(content);
    tabs.appendChild(button);
  });
  const visit = document.createElement("button");
  visit.type = "button";
  visit.className =
    "ds-base-button ds-base-button--medium ds-base-button--outline text-medium";
  visit.setAttribute("data-v-1d5c8edd", "");
  visit.setAttribute("data-v-94fa2a1c", "");
  visit.setAttribute("data-local-travel-visit", "");
  const visitContent = document.createElement("div");
  visitContent.className = "ds-base-button__content";
  visitContent.setAttribute("data-v-94fa2a1c", "");
  const visitText = document.createElement("span");
  visitText.className = "ds-base-button__content-inner";
  visitText.setAttribute("data-v-94fa2a1c", "");
  visitText.textContent = locale === "ar" ? "زيارة قطر" : "Visiting Qatar";
  visitContent.appendChild(visitText);
  const visitIcon = scope
    .querySelector(".offer-travel__tab--last svg:last-child")
    ?.cloneNode(true);
  if (visitIcon) visitContent.appendChild(visitIcon);
  visit.appendChild(visitContent);

  type NavState = {
    className: string | null;
    hidden: Map<HTMLElement, boolean>;
    buy: HTMLElement;
    restore: () => void;
  };
  const navStates = new Map<HTMLElement, NavState>();
  const prepareNav = (nav: HTMLElement): NavState => {
    const existing = navStates.get(nav);
    if (existing) return existing;
    const className = nav.getAttribute("class");
    const hidden = new Map<HTMLElement, boolean>();
    nav
      .querySelectorAll<HTMLElement>(
        ".navbar__menu--desktop, .navbar__btn_renew, .navbar__claim, .navbar__btn_lang"
      )
      .forEach(element =>
        hidden.set(element, element.classList.contains("hidden"))
      );
    const buy = document.createElement("span");
    buy.setAttribute("data-v-e12623f9", "");
    buy.setAttribute("data-local-travel-header-buy", "");
    const button = document.createElement("button");
    button.type = "button";
    button.className =
      "ds-base-button ds-base-button--small ds-base-button--primary text-small-medium navbar__btn";
    button.setAttribute("data-v-94fa2a1c", "");
    button.setAttribute("data-v-e12623f9", "");
    button.dataset.test = "select-ins-header";
    const content = document.createElement("div");
    content.className = "ds-base-button__content";
    content.setAttribute("data-v-94fa2a1c", "");
    const label = document.createElement("span");
    label.className = "ds-base-button__content-inner";
    label.setAttribute("data-v-94fa2a1c", "");
    label.textContent = locale === "ar" ? "شراء التأمين" : "Buy insurance";
    content.appendChild(label);
    button.appendChild(content);
    buy.appendChild(button);
    nav.querySelector(".navbar__btn_login")?.before(buy);
    const onBuy = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      scope
        .querySelector("#travel-hero-form")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      form
        .querySelector<HTMLInputElement>(
          'input[data-local-field="destination"]'
        )
        ?.focus({ preventScroll: true });
    };
    button.addEventListener("click", onBuy);
    nav.setAttribute("data-local-travel-scroll-header", "");
    const state = {
      className,
      hidden,
      buy,
      restore: () => {
        button.removeEventListener("click", onBuy);
        buy.remove();
        hidden.forEach((wasHidden, element) =>
          element.classList.toggle("hidden", wasHidden)
        );
        if (className === null) nav.removeAttribute("class");
        else nav.setAttribute("class", className);
        nav.removeAttribute("data-local-travel-scroll-header");
      },
    };
    navStates.set(nav, state);
    return state;
  };

  let inSidebar = false;
  let raf = 0;
  let cleaned = false;
  const update = () => {
    raf = 0;
    if (cleaned) return;
    const state = travelScrollState(view.scrollY, view.innerWidth);
    if (state.sidebar !== inSidebar) {
      inSidebar = state.sidebar;
      form.classList.toggle("position_scroll", inSidebar);
      form.classList.toggle("position_top", !inSidebar);
      side.classList.toggle("sticky", inSidebar);
      wrapper.hidden = !inSidebar;
      if (inSidebar) {
        grid.prepend(tabs);
        grid.appendChild(visit);
        wrapper.appendChild(form);
        if (range) {
          range.style.flexDirection = "column";
          range.style.gap = "var(--spacing-5)";
        }
      } else {
        tabs.remove();
        visit.remove();
        anchor.parentNode?.insertBefore(form, anchor.nextSibling);
        if (range) {
          if (originalRangeStyle === null) range.removeAttribute("style");
          else range.setAttribute("style", originalRangeStyle);
        }
      }
      onLayoutChange();
    }
    // Home replaces this nav when its menu opens. Resolve the live node each time.
    const nav = root.querySelector<HTMLElement>("nav.navbar");
    if (nav && !document.body.classList.contains("overflow-hidden")) {
      const saved = prepareNav(nav);
      nav.classList.toggle("navbar--scroll", state.compactHeader);
      nav.classList.toggle("navbar--start-scroll", state.leavingHeader);
      saved.hidden.forEach((wasHidden, element) =>
        element.classList.toggle("hidden", wasHidden || state.compactHeader)
      );
      saved.buy.hidden = !state.compactHeader;
      saved.buy.style.display = state.compactHeader ? "block" : "none";
    }
  };
  const schedule = () => {
    if (!raf && !cleaned) raf = view.requestAnimationFrame(update);
  };
  const observer = new view.MutationObserver(schedule);
  observer.observe(root, { childList: true });
  view.addEventListener("scroll", schedule, { passive: true });
  view.addEventListener("resize", schedule, { passive: true });
  update();
  return () => {
    cleaned = true;
    if (raf) view.cancelAnimationFrame(raf);
    observer.disconnect();
    view.removeEventListener("scroll", schedule);
    view.removeEventListener("resize", schedule);
    tabs.remove();
    visit.remove();
    anchor.parentNode?.insertBefore(form, anchor.nextSibling);
    anchor.remove();
    wrapper.remove();
    if (originalFormClass === null) form.removeAttribute("class");
    else form.setAttribute("class", originalFormClass);
    if (originalSideClass === null) side.removeAttribute("class");
    else side.setAttribute("class", originalSideClass);
    if (originalScopeStyle === null) scope.removeAttribute("style");
    else scope.setAttribute("style", originalScopeStyle);
    if (range) {
      if (originalRangeStyle === null) range.removeAttribute("style");
      else range.setAttribute("style", originalRangeStyle);
    }
    navStates.forEach(saved => saved.restore());
  };
}
