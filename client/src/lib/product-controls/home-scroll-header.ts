export function homeHeaderState(y: number) {
  return { compact: y > 600, leaving: y > 200 && y < 600 };
}

/** The source header changes at600; its two home form instances remain native. */
export function installHomeScrollHeader(
  root: HTMLElement,
  home: HTMLElement,
  locale: "ar" | "en"
): () => void {
  const document = home.ownerDocument;
  const view = document.defaultView;
  if (!view) return () => {};
  const formClasses = Array.from(
    home.querySelectorAll<HTMLElement>(".form-wrapper")
  ).map(element => ({ element, className: element.className }));
  const states = new Map<
    HTMLElement,
    { restore: () => void; buy: HTMLElement; hidden: Map<HTMLElement, boolean> }
  >();
  const prepare = (nav: HTMLElement) => {
    const existing = states.get(nav);
    if (existing) return existing;
    const className = nav.className;
    const marker = nav.getAttribute("data-local-home-scroll-header");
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
    buy.setAttribute("data-local-home-header-buy", "");
    const button = document.createElement("button");
    button.type = "button";
    button.className =
      "ds-base-button ds-base-button--small ds-base-button--primary text-small-medium navbar__btn";
    button.setAttribute("data-v-94fa2a1c", "");
    button.setAttribute("data-v-e12623f9", "");
    button.setAttribute("data-test", "select-ins-header");
    const content = document.createElement("div");
    content.className = "ds-base-button__content";
    content.setAttribute("data-v-94fa2a1c", "");
    const label = document.createElement("span");
    label.className = "ds-base-button__content-inner";
    label.setAttribute("data-v-94fa2a1c", "");
    label.textContent = locale === "ar" ? "شراء التأمين" : "Buy insurance";
    content.append(label);
    button.append(content);
    buy.append(button);
    nav.querySelector(".navbar__btn_login")?.before(buy);
    nav.setAttribute("data-local-home-scroll-header", "");
    const onBuy = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const phone = Array.from(
        home.querySelectorAll<HTMLInputElement>(
          'input[data-test="PhoneQC-input"]'
        )
      ).find(input => input.getBoundingClientRect().width > 0);
      if (!phone) return;
      phone
        .closest(".form-wrapper")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      phone.focus({ preventScroll: true });
    };
    button.addEventListener("click", onBuy);
    const state = {
      buy,
      hidden,
      restore: () => {
        button.removeEventListener("click", onBuy);
        buy.remove();
        nav.className = className;
        hidden.forEach((wasHidden, element) =>
          element.classList.toggle("hidden", wasHidden)
        );
        if (marker === null)
          nav.removeAttribute("data-local-home-scroll-header");
        else nav.setAttribute("data-local-home-scroll-header", marker);
      },
    };
    states.set(nav, state);
    return state;
  };
  let frame = 0;
  let stopped = false;
  const update = () => {
    frame = 0;
    if (stopped) return;
    const state = homeHeaderState(view.scrollY);
    formClasses.forEach(({ element }) =>
      element.classList.toggle("form-wrapper__scrolled", state.compact)
    );
    states.forEach((saved, nav) => {
      if (!root.contains(nav)) {
        saved.restore();
        states.delete(nav);
      }
    });
    const nav = root.querySelector<HTMLElement>("nav.navbar");
    // Home replaces its navbar when opening/closing its menu.
    if (!nav || document.body.classList.contains("overflow-hidden")) return;
    const saved = prepare(nav);
    nav.classList.toggle("navbar--scroll", state.compact);
    nav.classList.toggle("navbar--start-scroll", state.leaving);
    saved.hidden.forEach((wasHidden, element) =>
      element.classList.toggle("hidden", wasHidden || state.compact)
    );
    saved.buy.hidden = !state.compact;
    saved.buy.style.display = state.compact ? "block" : "none";
  };
  const schedule = () => {
    if (!frame && !stopped) frame = view.requestAnimationFrame(update);
  };
  const observer = new view.MutationObserver(schedule);
  observer.observe(root, { childList: true });
  view.addEventListener("scroll", schedule, { passive: true });
  view.addEventListener("resize", schedule, { passive: true });
  update();
  return () => {
    stopped = true;
    observer.disconnect();
    if (frame) view.cancelAnimationFrame(frame);
    view.removeEventListener("scroll", schedule);
    view.removeEventListener("resize", schedule);
    formClasses.forEach(({ element, className }) => {
      element.className = className;
    });
    states.forEach(state => state.restore());
  };
}
