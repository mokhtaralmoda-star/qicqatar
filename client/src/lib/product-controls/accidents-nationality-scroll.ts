export function accidentsNationalityScrollMetrics(
  height: number,
  total: number,
  top: number
) {
  const max = Math.max(0, total - height);
  const sizePercent =
    total > 0 ? Math.min(100, Math.max(5.5, (height / total) * 100)) : 100;
  const translatePercent =
    max > 0
      ? (Math.max(0, Math.min(max, top)) / max) *
        ((100 - sizePercent) / sizePercent) *
        100
      : 0;
  return { scrollable: height > 0 && max > 0, sizePercent, translatePercent };
}

export type NationalityScrollbar = { update: () => void; dispose: () => void };

export function accidentsNationalityScrollTarget(
  panel: HTMLElement
): HTMLElement {
  const list = panel.querySelector<HTMLElement>(".multiselect__content")!;
  // Native narrow/phone CSS gives UL overflow:auto!important.
  return /auto|scroll/.test(window.getComputedStyle(list).overflowY)
    ? list
    : panel;
}

/** Source VueScroll's native rail, rebuilt locally without source executables. */
export function installAccidentsNationalityScrollbar(
  panel: HTMLElement
): NationalityScrollbar {
  const host = panel.parentElement!;
  const rail = document.createElement("div");
  rail.className = "__rail-is-vertical";
  rail.setAttribute("aria-hidden", "true");
  rail.style.cssText =
    "position: absolute; z-index: 1; border-radius: 6px; background: rgba(1, 169, 154, 0); border-width: medium; border-style: none; border-color: currentcolor; border-image: none; width: 6px; top: 0px; bottom: 0px; right: 1px;";
  const wrap = document.createElement("div");
  wrap.className = "__bar-wrap-is-vertical";
  wrap.style.cssText =
    "position: absolute; border-radius: 6px; top: 0px; bottom: 0px; width: 100%;";
  const bar = document.createElement("div");
  bar.className = "__bar-is-vertical";
  bar.style.cssText =
    "cursor: pointer; position: absolute; margin: auto; transition: opacity 0.5s; user-select: none; border-radius: inherit; background: rgb(179, 192, 200); width: 6px; opacity: 0; left: 0px; right: 0px;";
  wrap.append(bar);
  rail.append(wrap);
  host.append(rail);
  let timer: number | undefined;
  let hovered = false;
  let drag: { y: number; top: number; id: number } | null = null;
  const update = () => {
    const hasPanelScroll =
      accidentsNationalityScrollTarget(panel) === panel &&
      panel.scrollHeight > panel.clientHeight;
    panel.style.overflow = hasPanelScroll ? "hidden scroll" : "hidden";
    panel.style.marginRight = hasPanelScroll ? "-15px" : "";
    const metrics = accidentsNationalityScrollMetrics(
      panel.clientHeight,
      panel.scrollHeight,
      panel.scrollTop
    );
    rail.style.display = metrics.scrollable ? "" : "none";
    bar.style.height = `${metrics.sizePercent}%`;
    bar.style.transform = `translateY(${metrics.translatePercent}%)`;
  };
  const hideLater = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!hovered && !drag) bar.style.opacity = "0";
    }, 500);
  };
  const show = () => {
    window.clearTimeout(timer);
    update();
    bar.style.opacity = "1";
  };
  const onScroll = () => {
    show();
    hideLater();
  };
  const onEnter = () => {
    hovered = true;
    show();
  };
  const onLeave = () => {
    hovered = false;
    hideLater();
  };
  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    drag = { y: event.clientY, top: panel.scrollTop, id: event.pointerId };
    show();
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
  };
  const onMove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    event.preventDefault();
    const metrics = accidentsNationalityScrollMetrics(
      panel.clientHeight,
      panel.scrollHeight,
      panel.scrollTop
    );
    const travel = wrap.clientHeight * (1 - metrics.sizePercent / 100);
    if (travel > 0)
      panel.scrollTop =
        drag.top +
        ((event.clientY - drag.y) / travel) *
          (panel.scrollHeight - panel.clientHeight);
    update();
  };
  const onUp = () => {
    drag = null;
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onUp);
    document.removeEventListener("pointercancel", onUp);
    hideLater();
  };
  const observer = new ResizeObserver(update);
  observer.observe(panel);
  panel.addEventListener("scroll", onScroll);
  host.addEventListener("mouseenter", onEnter);
  host.addEventListener("mouseleave", onLeave);
  bar.addEventListener("pointerdown", onDown);
  update();
  return {
    update,
    dispose: () => {
      onUp();
      window.clearTimeout(timer);
      observer.disconnect();
      panel.removeEventListener("scroll", onScroll);
      host.removeEventListener("mouseenter", onEnter);
      host.removeEventListener("mouseleave", onLeave);
      bar.removeEventListener("pointerdown", onDown);
      rail.remove();
    },
  };
}
