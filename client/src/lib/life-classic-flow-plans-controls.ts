import EmblaCarousel, { type EmblaCarouselType } from "embla-carousel";
import { lifeClassicCoverageMarkup } from "./life-classic-coverage-markup";
import {
  chooseLifeClassicReferencePlan,
  isLifeClassicFlowLimitsRoute,
  lifeClassicLimitsPreviewPath,
  lifeClassicReferenceSelection,
} from "./life-classic-reference-flow";

export interface LifeClassicFlowPlansContext {
  locale: "ar" | "en";
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export function isLifeClassicFlowPlansRoute(route: string): boolean {
  return (
    route
      .split(/[?#]/, 1)[0]
      .replace(/^\/+|\/+$/g, "")
      .replace(/^(ar|en)\//, "") === "life-classic/flow/plans"
  );
}

const installed = new WeakMap<HTMLElement, () => void>();

/** Public UI only. Does not create a lead, quote, policy, payment or identity record. */
export function installLifeClassicFlowPlansControls(
  root: HTMLElement,
  context: LifeClassicFlowPlansContext
): () => void {
  installed.get(root)?.();
  const limits = isLifeClassicFlowLimitsRoute(context.route);
  if (!limits && !isLifeClassicFlowPlansRoute(context.route)) return () => {};
  const scopeSelector = `main[data-product-id="life-classic-flow-${limits ? "limits" : "plans"}"]`;
  const scope = root.matches(scopeSelector)
    ? root
    : root.querySelector<HTMLElement>(scopeSelector);
  if (!scope) return () => {};
  const restores: (() => void)[] = [];
  const seen = new WeakMap<Element, Set<string>>();
  const attribute = (
    element: HTMLElement,
    name: string,
    value: string | null
  ) => {
    let names = seen.get(element);
    if (!names) {
      names = new Set();
      seen.set(element, names);
    }
    if (!names.has(name)) {
      names.add(name);
      const old = element.getAttribute(name);
      restores.push(() =>
        old === null
          ? element.removeAttribute(name)
          : element.setAttribute(name, old)
      );
    }
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  };
  const renderPlanSelection = () => {
    const selected = lifeClassicReferenceSelection().plan;
    scope
      .querySelectorAll<HTMLElement>("[data-local-plan-choice]")
      .forEach(button =>
        attribute(
          button,
          "aria-pressed",
          String(button.dataset.localPlanChoice === selected)
        )
      );
  };
  if (!limits) renderPlanSelection();
  const slides = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-review-slide]")
  );
  const dots = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-review-index]")
  );
  const viewport = scope.querySelector<HTMLElement>(".ds-carousel__viewport");
  let carousel: EmblaCarouselType | null = null;
  if (viewport && slides.length) {
    // CarouselQC renders all slides in its flex track. Hidden slides would break
    // both Embla's measurements and the source track's intrinsic height.
    slides.forEach(slide => attribute(slide, "hidden", null));
    carousel = EmblaCarousel(viewport, {
      duration: 20,
      direction: context.locale === "ar" ? "rtl" : "ltr",
      slidesToScroll: 1,
      loop: false,
    });
  }
  let activeIndex = 0;
  const renderReview = (index: number) => {
    activeIndex = index;
    slides.forEach((slide, position) => {
      if (!carousel) attribute(slide, "hidden", position === index ? null : "");
      attribute(slide, "aria-hidden", String(position !== index));
    });
    dots.forEach((dot, position) => {
      const active = position === index;
      attribute(dot, "aria-current", active ? "true" : "false");
      attribute(dot, "aria-pressed", String(active));
      attribute(dot, "data-active", String(active));
      const classes = (dot.getAttribute("class") ?? "")
        .split(/\s+/)
        .filter(name => name && name !== "ds-pagination-dots__dot--active");
      if (active) classes.push("ds-pagination-dots__dot--active");
      attribute(dot, "class", classes.join(" "));
    });
  };
  const showReview = (index: number) => {
    if (!Number.isInteger(index) || index < 0 || index >= slides.length) return;
    if (carousel) carousel.scrollTo(index);
    renderReview(index);
  };
  const syncReview = () => {
    if (carousel) renderReview(carousel.selectedScrollSnap());
  };
  if (carousel) carousel.on("select", syncReview).on("reInit", syncReview);
  if (slides.length) renderReview(0);

  let dialog = scope.querySelector<HTMLElement>("[data-local-coverage-dialog]");
  let generatedDialog: HTMLElement | null = null;
  if (!dialog && typeof scope.ownerDocument.createElement === "function") {
    const template = scope.ownerDocument.createElement("template");
    template.innerHTML = lifeClassicCoverageMarkup(context.locale);
    generatedDialog = template.content.firstElementChild as HTMLElement | null;
    if (generatedDialog) {
      scope.append(generatedDialog);
      dialog = generatedDialog;
    }
  }
  let returnFocus: HTMLElement | null = null;
  let previousOverflow: string | null = null;
  const unlockBody = () => {
    const style = scope.ownerDocument.body?.style;
    if (previousOverflow !== null && style) {
      style.overflow = previousOverflow;
      previousOverflow = null;
    }
  };
  const closeCoverage = () => {
    if (!dialog) return;
    attribute(dialog, "hidden", "");
    attribute(dialog, "aria-hidden", "true");
    unlockBody();
    returnFocus?.focus();
    returnFocus = null;
  };
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };
  const click = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !scope.contains(target)) return;
    const back = target.closest("[data-local-classic-back]");
    if (back) {
      stop(event);
      context.navigate(`/${context.locale}/life-classic`);
      return;
    }
    const choice = target.closest<HTMLElement>("[data-local-plan-choice]");
    if (choice) {
      const plan = choice.dataset.localPlanChoice;
      if (plan !== "plus" && plan !== "classic") return;
      stop(event);
      chooseLifeClassicReferencePlan(plan);
      renderPlanSelection();
      context.navigate(lifeClassicLimitsPreviewPath(context.locale));
      return;
    }
    const dot = target.closest<HTMLElement>("[data-local-review-index]");
    if (dot) {
      stop(event);
      showReview(Number(dot.dataset.localReviewIndex));
      return;
    }
    const open = target.closest<HTMLElement>("[data-local-coverage-open]");
    if (open) {
      stop(event);
      if (!dialog) {
        context.onNotice(
          context.locale === "ar"
            ? "تعذّر عرض نافذة التغطية المحلية. لم يُفتح طلب أو تُرسل بيانات."
            : "The local coverage panel could not be displayed. No application was opened or data sent."
        );
        return;
      }
      returnFocus = open;
      attribute(dialog, "hidden", null);
      attribute(dialog, "aria-hidden", "false");
      const bodyStyle = scope.ownerDocument.body?.style;
      if (bodyStyle && previousOverflow === null) {
        previousOverflow = bodyStyle.overflow;
        bodyStyle.overflow = "hidden";
      }
      dialog.querySelector<HTMLElement>("[data-local-coverage-close]")?.focus();
      return;
    }
    if (
      target.closest("[data-local-coverage-close]") ||
      target.closest("[data-local-coverage-backdrop]") ||
      target === dialog
    ) {
      stop(event);
      closeCoverage();
    }
  };
  const keydown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && dialog && !dialog.hasAttribute("hidden")) {
      stop(event);
      closeCoverage();
      return;
    }
    if (dialog && !dialog.hasAttribute("hidden") && event.key === "Tab") {
      const controls = Array.from(
        dialog.querySelectorAll<HTMLElement>('button, a[href], [tabindex="0"]')
      ).filter(
        element =>
          !element.hasAttribute("hidden") &&
          !element.hasAttribute("disabled") &&
          !element.closest('[aria-hidden="true"]')
      );
      if (controls.length) {
        const current = controls.indexOf(
          root.ownerDocument.activeElement as HTMLElement
        );
        if (event.shiftKey && current <= 0) {
          event.preventDefault();
          controls[controls.length - 1].focus();
        } else if (
          !event.shiftKey &&
          (current === -1 || current === controls.length - 1)
        ) {
          event.preventDefault();
          controls[0].focus();
        }
      }
      return;
    }
    if (
      !(event.target instanceof Element) ||
      !event.target.closest("[data-local-review-index]") ||
      !slides.length
    )
      return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    stop(event);
    const forward =
      event.key === (context.locale === "ar" ? "ArrowLeft" : "ArrowRight");
    // The source carousel is not infinite: never jump from last to first.
    showReview(
      Math.max(0, Math.min(slides.length - 1, activeIndex + (forward ? 1 : -1)))
    );
    dots[activeIndex]?.focus();
  };
  root.addEventListener("click", click, true);
  root.addEventListener("keydown", keydown);
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    root.removeEventListener("click", click, true);
    root.removeEventListener("keydown", keydown);
    carousel?.off("select", syncReview);
    carousel?.off("reInit", syncReview);
    carousel?.destroy();
    unlockBody();
    for (let i = restores.length - 1; i >= 0; i--) restores[i]();
    generatedDialog?.remove();
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
