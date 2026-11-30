import {
  buildVisitorNormalForm,
  type VisitorNormalLocale,
} from "./visitor-normal-form";
import {
  installVisitorNormalControls,
  type VisitorNormalControlContext,
} from "./visitor-normal-controls";

const SLIDER_ART = [
  "/qic-product-assets/bcca0cf5d93a37add6f0.png",
  "/qic-product-assets/9d8530ff51af65c68175.png",
  "/qic-product-assets/220b667ac2cbe473c397.png",
];
const SLIDER_ALTS: Record<VisitorNormalLocale, string[]> = {
  ar: [
    "التأمين الصحي الإلزامي للزائرين في قطر",
    "التأمين الصحي للزائرين في قطر",
    "التأمين الصحي لتأشيرات الزيارة في قطر",
  ],
  en: [
    "mandatory health insurance for visitors in qatar",
    "medical insurance for visitors in qatar",
    "health insurance for visit visa qatar",
  ],
};

export function useVisitorStickyTarget(
  scrollY: number,
  viewportWidth: number
): boolean {
  return scrollY >= 0.1 && viewportWidth > 1087;
}

/** The public normal branch teleports one form, never a duplicate set of values. */
export function installVisitorNormalLanding(
  main: HTMLElement,
  context: VisitorNormalControlContext
): () => void {
  const heroTarget = main.querySelector<HTMLElement>(
    "[data-local-visitor-hero-target]"
  );
  const stickyTarget = main.querySelector<HTMLElement>(
    "[data-local-visitor-sticky-target]"
  );
  if (!heroTarget || !stickyTarget || main.dataset.sourceState !== "normal-ocr")
    return () => {};
  heroTarget.innerHTML = buildVisitorNormalForm(context.locale);
  const form = heroTarget.querySelector<HTMLElement>(
    "[data-local-visitor-normal-form]"
  );
  if (!form) return () => {};
  // Vue's VisitorsForm-owned nodes carry its SFC scope; DS child internals retain their native hashes.
  form
    .querySelectorAll<HTMLElement>(
      "h4, .form-wrapper__inputs, .grid-list-xs, .grid-group-small, .date-annotation, .nationality-select, .nationality-select__list, .nationality-select__option, .form-wrapper__duration, .form-wrapper__duration span, .form-wrapper__btn, .visitors-b2b-link, [data-test=InputDateQC], .ds-base-select[data-test]"
    )
    .forEach(node => node.setAttribute("data-v-506c09f4", ""));
  form
    .querySelector<HTMLElement>(".form-wrapper__btn")
    ?.setAttribute("data-v-94fa2a1c", "");
  form
    .querySelector<HTMLElement>(".visitors-b2b-link svg")
    ?.setAttribute("data-v-506c09f4", "");
  const controlsCleanup = installVisitorNormalControls(main, context);
  const updatePlacement = () => {
    const sticky = useVisitorStickyTarget(window.scrollY, window.innerWidth);
    const target = sticky ? stickyTarget : heroTarget;
    if (form.parentElement !== target) {
      form.dispatchEvent(new Event("qic:visitor-form-move"));
      const focus = form.contains(document.activeElement)
        ? (document.activeElement as HTMLElement)
        : null;
      target.append(form);
      focus?.focus({ preventScroll: true });
    }
    heroTarget.classList.toggle("offer-visitors__form", !sticky);
    stickyTarget.classList.toggle("main__form-wrapper", sticky);
    main.dataset.localVisitorFormPosition = sticky ? "sticky" : "hero";
  };
  window.addEventListener("scroll", updatePlacement, { passive: true });
  window.addEventListener("resize", updatePlacement);
  updatePlacement();

  const slider = main.querySelector<HTMLElement>(".slider-visitors");
  const slides = Array.from(
    slider?.querySelectorAll<HTMLElement>("[data-local-visitor-slide]") ?? []
  );
  const image = slider?.querySelector<HTMLImageElement>(
    ".slider-visitors__image"
  );
  let index = 0;
  let interval: ReturnType<typeof setInterval> | undefined;
  const activate = (next: number) => {
    if (!slides.length) return;
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle("active", active);
      slide.setAttribute("aria-current", String(active));
      slide
        .querySelector(".slider-visitors__pagination")
        ?.classList.toggle("active", active);
      slide.querySelector("i[data-id]")?.classList.toggle("active", active);
    });
    if (image) {
      image.src = SLIDER_ART[index];
      image.alt = SLIDER_ALTS[context.locale][index];
    }
  };
  const restart = () => {
    if (interval) clearInterval(interval);
    if (
      slides.length &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      interval = setInterval(() => activate(index + 1), 7000);
    }
  };
  const handlers = slides.map((slide, i) => {
    const click = (event: Event) => {
      event.preventDefault();
      activate(i);
      restart();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") click(event);
    };
    slide.addEventListener("click", click);
    slide.addEventListener("keydown", key);
    return { slide, click, key };
  });
  activate(0);
  restart();
  let cleaned = false;
  return () => {
    if (cleaned) return;
    cleaned = true;
    window.removeEventListener("scroll", updatePlacement);
    window.removeEventListener("resize", updatePlacement);
    if (interval) clearInterval(interval);
    handlers.forEach(({ slide, click, key }) => {
      slide.removeEventListener("click", click);
      slide.removeEventListener("keydown", key);
    });
    controlsCleanup();
    form.remove();
    heroTarget.classList.add("offer-visitors__form");
    stickyTarget.classList.remove("main__form-wrapper");
    delete main.dataset.localVisitorFormPosition;
  };
}
