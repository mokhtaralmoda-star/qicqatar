export function homeArticleSnapPoints(
  maxScroll: number,
  step: number
): number[] {
  if (maxScroll <= 0 || step <= 0) return [0];
  const points = [0];
  for (let position = step; position < maxScroll - 1; position += step)
    points.push(position);
  points.push(maxScroll);
  return points;
}

/** Restore the source image-load state and multi-card Swiper's native snap grid. */
export function installHomeArticles(
  root: HTMLElement,
  locale: "ar" | "en"
): () => void {
  const rss = root.querySelector<HTMLElement>(".rss");
  const scroller = rss?.querySelector<HTMLElement>(".swiper");
  const view = root.ownerDocument.defaultView;
  if (!rss || !scroller || !view) return () => {};
  const originalScrollerStyle = scroller.getAttribute("style");
  const cleanups: (() => void)[] = [];
  const more = rss.querySelector<HTMLAnchorElement>(".rss__list-item-last");
  if (more) {
    const original = new Map(
      ["href", "target", "rel"].map(name => [name, more.getAttribute(name)])
    );
    more.href = `https://qic.online/${locale}/blog`;
    more.target = "_blank";
    more.rel = "noopener noreferrer";
    cleanups.push(() =>
      original.forEach((value, name) => {
        if (value === null) more.removeAttribute(name);
        else more.setAttribute(name, value);
      })
    );
  }
  rss
    .querySelectorAll<HTMLImageElement>(".rss__list-item .slide-picture img")
    .forEach(image => {
      const loader = image.parentElement?.querySelector<HTMLElement>(".loader");
      const originalClass = image.className;
      const picture = image.parentElement;
      const loaderNext = loader?.nextSibling;
      const loaded = () => {
        if (!image.complete || image.naturalWidth === 0) return;
        image.classList.remove("hidden");
        loader?.remove();
      };
      image.addEventListener("load", loaded);
      loaded(); // Cached images can complete before the controller is installed.
      cleanups.push(() => {
        image.removeEventListener("load", loaded);
        image.className = originalClass;
        if (loader && picture)
          picture.insertBefore(
            loader,
            loaderNext?.parentNode === picture ? loaderNext : null
          );
      });
    });
  const originalBullets = Array.from(
    rss.querySelectorAll<HTMLElement>(".swiper-pagination-bullet")
  );
  let bullets = [...originalBullets];
  const pagination = rss.querySelector<HTMLElement>(".rss__swiper-pagination");
  const gallery = rss.querySelector<HTMLElement>(".rss__wrapper");
  const originalGalleryClass = gallery?.className;
  const originalScroll = scroller.scrollLeft;
  const previous = rss.querySelector<HTMLElement>(".rss__swiper-btn-prev");
  const next = rss.querySelector<HTMLElement>(".rss__swiper-btn-next");
  const controls = [previous, next, ...bullets].filter((e): e is HTMLElement =>
    Boolean(e)
  );
  const attributes = controls.map(element => ({
    element,
    attrs: new Map(
      [
        "class",
        "role",
        "tabindex",
        "aria-label",
        "aria-disabled",
        "aria-current",
      ].map(name => [name, element.getAttribute(name)])
    ),
  }));
  controls.forEach(element => {
    element.setAttribute("role", "button");
    element.tabIndex = 0;
  });
  previous?.setAttribute(
    "aria-label",
    locale === "ar" ? "المقال السابق" : "Previous article"
  );
  next?.setAttribute(
    "aria-label",
    locale === "ar" ? "المقال التالي" : "Next article"
  );
  bullets.forEach((element, index) =>
    element.setAttribute(
      "aria-label",
      `${locale === "ar" ? "مقال" : "Article"} ${index + 1}`
    )
  );
  let points = [0];
  let index = 0;
  const direction = locale === "ar" ? -1 : 1;
  const nearest = () =>
    points.reduce(
      (best, position, i) =>
        Math.abs(position - Math.abs(scroller.scrollLeft)) <
        Math.abs(points[best] - Math.abs(scroller.scrollLeft))
          ? i
          : best,
      0
    );
  const update = () => {
    index = nearest();
    gallery?.classList.toggle("start", index === 0);
    gallery?.classList.toggle(
      "end",
      index === points.length - 1 && index !== 0
    );
    bullets.forEach((bullet, i) => {
      bullet.classList.toggle("swiper-pagination-bullet-active", i === index);
      if (i === index) bullet.setAttribute("aria-current", "true");
      else bullet.removeAttribute("aria-current");
    });
    [
      [previous, index === 0],
      [next, index === points.length - 1],
    ].forEach(([element, disabled]) => {
      if (!(element instanceof view.HTMLElement)) return;
      element.classList.toggle("swiper-button-disabled", Boolean(disabled));
      element.setAttribute("aria-disabled", String(disabled));
    });
  };
  const measure = () => {
    const slide = scroller.querySelector<HTMLElement>(".swiper-slide");
    const style = slide && view.getComputedStyle(slide);
    const step = slide
      ? slide.getBoundingClientRect().width +
        parseFloat(style!.marginLeft || "0") +
        parseFloat(style!.marginRight || "0")
      : 280;
    points = homeArticleSnapPoints(
      scroller.scrollWidth - scroller.clientWidth,
      step
    );
    if (pagination) {
      while (bullets.length > points.length) bullets.pop()?.remove();
      while (bullets.length < points.length) {
        const i = bullets.length;
        const bullet =
          originalBullets[i] ?? root.ownerDocument.createElement("span");
        bullet.className = "swiper-pagination-bullet";
        bullet.setAttribute("role", "button");
        bullet.tabIndex = 0;
        bullet.setAttribute(
          "aria-label",
          `${locale === "ar" ? "مقال" : "Article"} ${i + 1}`
        );
        pagination.append(bullet);
        bullets.push(bullet);
      }
    }
    update();
  };
  const go = (target: number, instant = false) => {
    index = Math.max(0, Math.min(points.length - 1, target));
    scroller.scrollTo({
      left: direction * points[index],
      behavior:
        instant || view.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
    });
  };
  const action = (event: Event) => {
    const target = event.target;
    if (!(target instanceof view.Element)) return;
    const control = target.closest<HTMLElement>(
      ".rss__swiper-btn-prev, .rss__swiper-btn-next, .swiper-pagination-bullet"
    );
    if (
      !control ||
      (control !== previous && control !== next && !bullets.includes(control))
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (control.getAttribute("aria-disabled") === "true") return;
    go(
      control === previous
        ? index - 1
        : control === next
          ? index + 1
          : bullets.indexOf(control)
    );
  };
  const key = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") action(event);
  };
  let pointer: { id: number; x: number; left: number; moved: boolean } | null =
    null;
  let suppressClick = false;
  scroller.style.touchAction = "pan-y";
  const down = (event: PointerEvent) => {
    if (event.button !== 0) return;
    pointer = {
      id: event.pointerId,
      x: event.clientX,
      left: scroller.scrollLeft,
      moved: false,
    };
    suppressClick = false;
  };
  const move = (event: PointerEvent) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const distance = event.clientX - pointer.x;
    if (Math.abs(distance) < 8 && !pointer.moved) return;
    pointer.moved = true;
    suppressClick = true;
    try {
      scroller.setPointerCapture(event.pointerId);
    } catch {
      /* Synthetic QA events have no active pointer. */
    }
    scroller.scrollLeft = pointer.left - distance;
  };
  const up = () => {
    if (pointer?.moved) go(nearest());
    pointer = null;
  };
  const suppress = (event: MouseEvent) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    suppressClick = false;
  };
  const observer = new view.ResizeObserver(measure);
  observer.observe(scroller);
  measure();
  rss.addEventListener("click", action, true);
  rss.addEventListener("keydown", key, true);
  scroller.addEventListener("scroll", update, { passive: true });
  scroller.addEventListener("pointerdown", down);
  scroller.addEventListener("pointermove", move);
  view.addEventListener("pointerup", up);
  view.addEventListener("pointercancel", up);
  scroller.addEventListener("click", suppress, true);
  return () => {
    observer.disconnect();
    rss.removeEventListener("click", action, true);
    rss.removeEventListener("keydown", key, true);
    scroller.removeEventListener("scroll", update);
    scroller.removeEventListener("pointerdown", down);
    scroller.removeEventListener("pointermove", move);
    view.removeEventListener("pointerup", up);
    view.removeEventListener("pointercancel", up);
    scroller.removeEventListener("click", suppress, true);
    cleanups.forEach(cleanup => cleanup());
    if (gallery && originalGalleryClass !== undefined)
      gallery.className = originalGalleryClass;
    pagination?.replaceChildren(...originalBullets);
    scroller.scrollLeft = originalScroll;
    attributes.forEach(({ element, attrs }) =>
      attrs.forEach((value, name) => {
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      })
    );
    scroller.style.touchAction = "";
    if (originalScrollerStyle === null) scroller.removeAttribute("style");
    else scroller.setAttribute("style", originalScrollerStyle);
  };
}
