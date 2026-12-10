import type { TravelLocale } from "./travel";

export type MobileTravelDateField = {
  field: "departure" | "return";
  label: string;
  value: string;
  active: boolean;
};

export function isTravelCalendarMobile(document: Document): boolean {
  return (document.defaultView?.innerWidth ?? 1280) <= 768;
}

/** Native DSModal shell; these readonly date mirrors never become public query fields. */
export function makeTravelCalendarMobile(
  document: Document,
  menu: HTMLElement,
  locale: TravelLocale,
  fields: MobileTravelDateField[],
  hint: HTMLElement
): HTMLElement {
  const make = (tag: string, className: string, scope = "7664716b") => {
    const element = document.createElement(tag);
    element.className = className;
    element.setAttribute(`data-v-${scope}`, "");
    return element;
  };
  const modal = make(
    "div",
    `ds-modal ds-modal--center ds-modal--mobile ds-modal--${locale === "ar" ? "rtl rtl" : "ltr"} ds-modal--with-grabber ds-input-date__modal travel-form__input-date-modal`
  );
  modal.setAttribute("data-test", "InputDateQC");
  modal.dataset.localTravelCalendar = menu.dataset.localTravelCalendar;
  modal.dataset.localTravelCalendarCount = "1";
  modal.dataset.localTravelCalendarMobile = "true";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute(
    "aria-label",
    locale === "ar" ? "تواريخ السفر" : "Travel dates"
  );
  modal.dir = locale === "ar" ? "rtl" : "ltr";
  menu.removeAttribute("data-local-travel-calendar");
  menu.removeAttribute("role");
  menu.removeAttribute("aria-label");
  const backdrop = make("div", "ds-modal__backdrop");
  backdrop.setAttribute("data-local-travel-calendar-close", "");
  const inner = make("div", "ds-modal__inner");
  const root = make("div", "ds-modal__root");
  root.appendChild(make("div", "ds-modal__grabber"));
  const header = make("div", "ds-modal__header");
  const title = make("div", "ds-modal__header-title heading-5");
  title.textContent = locale === "ar" ? "تواريخ السفر" : "Travel dates";
  const inputs = make("div", "ds-modal__inputs");
  const range = document.createElement("div");
  range.className = "ds-input-date__trigger-range";
  range.style.gap = "var(--spacing-4)";
  range.style.flexDirection = "row";
  range.style.direction = locale === "ar" ? "rtl" : "ltr";
  fields.forEach(field => {
    const base = make(
      "div",
      "ds-input-date__modal-input ds-base-input",
      "aef2441b"
    );
    base.dataset.test = "InputQC-root";
    base.style.setProperty("--v01ef2f38", "auto");
    const wrapper = make(
      "div",
      `ds-base-input__wrapper ds-base-input__wrapper--loading-overlay${field.active ? " ds-base-input__wrapper--focus" : ""}${field.value ? " ds-base-input__wrapper--filled" : ""}`,
      "aef2441b"
    );
    const inner = make("div", "ds-base-input__inner", "aef2441b");
    const label = make("label", "ds-base-input__label text-medium", "aef2441b");
    label.dataset.test = "InputQC-label";
    label.textContent = field.label;
    const value = make(
      "div",
      "ds-base-input__inner-value ds-base-input__inner",
      "aef2441b"
    );
    const scroll = make(
      "div",
      "ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll",
      "aef2441b"
    );
    const input = make(
      "input",
      `ds-base-input__field ds-base-input__field--default text-medium ds-base-input__field--is-ltr${field.active ? " ds-base-input__field--focus" : ""}${field.value ? " ds-base-input__field--filled" : field.active ? " ds-base-input__field--placeholder" : ""}`,
      "aef2441b"
    ) as HTMLInputElement;
    input.type = "text";
    input.inputMode = "numeric";
    input.autocomplete = "off";
    input.readOnly = true;
    input.placeholder = " ";
    input.value = field.value;
    input.dataset.test = "InputQC";
    input.dataset.localTravelCalendarField = field.field;
    scroll.appendChild(input);
    value.appendChild(scroll);
    inner.append(label, value);
    wrapper.appendChild(inner);
    base.appendChild(wrapper);
    range.appendChild(base);
  });
  inputs.appendChild(range);
  header.append(title, inputs);
  const content = make("div", "ds-modal__content");
  const calendar = make(
    "div",
    `ds-base-calendar${locale === "ar" ? " ds-base-calendar--rtl" : ""}`,
    "f0d0aab0"
  );
  calendar.dataset.test = "InputDateQC-calendar";
  calendar.dir = locale === "ar" ? "rtl" : "ltr";
  calendar.style.setProperty("--calendar-width", "740px");
  const dpMain = make(
    "div",
    "dp__main dp__theme_light dp__flex_display",
    "f0d0aab0"
  );
  dpMain.setAttribute("data-datepicker-instance", "");
  dpMain.dataset.dpMobile = "true";
  dpMain.dataset.test = "InputDateQC-calendar-datepicker";
  const outer = document.createElement("div");
  outer.className = "dp__outer_menu_wrap";
  outer.appendChild(menu);
  // Native datepicker structure preserves the inline calendar's baseline.
  const portal = document.createElement("div");
  portal.appendChild(outer);
  dpMain.append(document.createElement("div"), portal);
  calendar.appendChild(dpMain);
  content.appendChild(calendar);
  const footer = make("div", "ds-modal__footer");
  hint.className = "flow-travel-dates-widget__multitrip-calendar-footer";
  hint.setAttribute("data-v-1d5c8edd", "");
  const save = make(
    "button",
    "ds-base-button ds-base-button--large ds-base-button--primary text-medium ds-modal__footer-close"
  ) as HTMLButtonElement;
  save.type = "button";
  save.setAttribute("data-v-94fa2a1c", "");
  save.setAttribute("data-local-travel-calendar-close", "");
  const saveContent = make("div", "ds-base-button__content", "94fa2a1c");
  const saveText = make("span", "ds-base-button__content-inner", "94fa2a1c");
  saveText.textContent = locale === "ar" ? "حفظ" : "Save";
  saveContent.appendChild(saveText);
  save.appendChild(saveContent);
  footer.append(hint, save);
  // Self-contained close: the sheet is portaled, so wire the close targets here.
  const closeSheet = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    modal.dispatchEvent(new CustomEvent("qic-travel-sheet-close", { bubbles: true }));
    if (modal.isConnected) modal.remove();
  };
  save.style.touchAction = "manipulation";
  save.addEventListener("pointerdown", closeSheet);
  save.addEventListener("touchstart", closeSheet, { passive: false });
  save.addEventListener("click", closeSheet);
  backdrop.style.touchAction = "manipulation";
  backdrop.addEventListener("pointerdown", closeSheet);
  backdrop.addEventListener("touchstart", closeSheet, { passive: false });
  backdrop.addEventListener("click", closeSheet);
  root.append(header, content, footer);
  inner.appendChild(root);
    modal.append(backdrop, inner);

  // PIN-SHEET: تثبيت التقويم داخل الشاشة كـ sheet سفلي (inline !important يتغلّب على أي ستايل)
  const pin = (el: HTMLElement, css: Record<string, string>) => {
    Object.keys(css).forEach(key =>
      el.style.setProperty(key, css[key], "important")
    );
  };
  pin(modal, {
    position: "fixed",
    top: "0",
    left: "0",
    right: "0",
    bottom: "0",
    inset: "0",
    transform: "none",
    "z-index": "2147483000",
    display: "flex",
    "align-items": "flex-end",
    "justify-content": "center",
    background: "transparent",
    margin: "0",
    padding: "8vh 0 calc(env(safe-area-inset-bottom, 0px) + 10px)",
    "box-sizing": "border-box",
    overflow: "hidden",
  });
  pin(backdrop, {
    position: "absolute",
    inset: "0",
    transform: "none",
    margin: "0",
    background: "rgba(15,23,42,.45)",
    display: "block",
  });
  pin(inner, {
    position: "relative",
    transform: "none",
    margin: "0",
    "z-index": "1",
    width: "100%",
    "max-width": "560px",
    "max-height": "92vh",
    "min-height": "0",
    display: "flex",
    "flex-direction": "column",
  });
  pin(root, {
    width: "100%",
    transform: "none",
    margin: "0",
    background: "#fff",
    "border-radius": "20px 20px 0 0",
    padding: "10px 12px calc(env(safe-area-inset-bottom, 0px) + 58px)",
    "box-shadow": "0 -10px 40px rgba(15,23,42,.22)",
    overflow: "auto",
    "max-height": "92vh",
    "box-sizing": "border-box",
  });
  pin(content, {
    overflow: "auto",
    flex: "1 1 auto",
    "min-height": "0",
    padding: "0",
  });
  pin(calendar, {
    width: "100%",
    "max-width": "100%",
    "min-width": "0",
    "box-sizing": "border-box",
  });
  pin(footer, {
    position: "sticky",
    bottom: "0",
    "z-index": "3",
    background: "#fff",
    "padding-top": "8px",
  });  calendar.style.setProperty("--calendar-width", "100%", "important");
  pin(dpMain, {
    width: "100%",
    "max-width": "100%",
    display: "block",
    "box-sizing": "border-box",
  });
  pin(menu, {
    position: "relative",
    width: "100%",
    "max-width": "100%",
    "min-width": "0",
    "box-sizing": "border-box",
    "box-shadow": "none",
    border: "0",
    background: "#fff",
  });

  return modal;
}
