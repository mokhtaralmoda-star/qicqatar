import type { AccidentsControlContext, AccidentsLocale } from "./accidents";
import catalog from "./accidents-nationalities.json";
import { accidentsNationalityIdPath } from "./accidents-user-id";
import { saveAccidentsNationality } from "./accidents-flow-session";
import {
  accidentsNationalityScrollTarget,
  installAccidentsNationalityScrollbar,
  type NationalityScrollbar,
} from "./accidents-nationality-scroll";

export type AccidentsNationality = {
  code: string;
  label: string;
  flag: string;
};
export const ACCIDENTS_NATIONALITIES: Record<
  AccidentsLocale,
  readonly AccidentsNationality[]
> = catalog;
export function accidentsNationalityOptions(
  locale: AccidentsLocale,
  search = ""
): readonly AccidentsNationality[] {
  const query = search.toLowerCase().trim();
  return ACCIDENTS_NATIONALITIES[locale].filter(option =>
    option.label.toLowerCase().includes(query)
  );
}
export function accidentsNationalityValid(
  locale: AccidentsLocale,
  code: string | null
): boolean {
  return (
    !!code &&
    ACCIDENTS_NATIONALITIES[locale].some(option => option.code === code)
  );
}
export function accidentsPhoneAgent(agent: string): boolean {
  return /Android.*Mobile|iPhone|iPod|Windows Phone|IEMobile|BlackBerry|BB10|Opera Mini/i.test(
    agent
  );
}
const requiredCopy = { ar: "اختر الجنسية", en: "Select Nationality" };

type SelectView = {
  multiselect: HTMLElement;
  container: HTMLElement;
  input: HTMLInputElement;
  tags: HTMLElement;
  list: HTMLElement;
  ul: HTMLElement;
  panel: HTMLElement;
  elements: HTMLElement[];
  emptyRows: HTMLElement[];
  visible: HTMLElement[];
  mobile: boolean;
  scrollbar: NationalityScrollbar | null;
};

export function installAccidentsNationalityControls(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const form = root.querySelector<HTMLFormElement>(
    ".pab-user-nationality form.boxForm_step5"
  );
  const main = form?.querySelector<HTMLElement>(".multiselect");
  const mobileTemplate = root.querySelector<HTMLTemplateElement>(
    "template[data-accidents-nationality-mobile]"
  );
  if (!form || !main) return () => {};
  const initialMarkup = form.innerHTML;
  let bodyLock: {
    overflow: string;
    priority: string;
    hadClass: boolean;
  } | null = null;
  const phone = () => accidentsPhoneAgent(navigator.userAgent);
  let selected: string | null = null;
  let active: SelectView | null = null;
  let popup: HTMLElement | null = null;
  let pointer = 0;
  let pointerDirty = false;
  let closing = false;
  let disposed = false;

  const viewFor = (multiselect: HTMLElement, mobile = false): SelectView => {
    const input = multiselect.querySelector<HTMLInputElement>(
      "input.multiselect__input"
    )!;
    input.disabled = !mobile && phone();
    input.readOnly = false;
    input.autocomplete = "off";
    input.setAttribute("data-private", "true");
    input.setAttribute("data-hj-suppress", "");
    input.value = "";
    multiselect.classList.toggle("multiselect--disabled", !mobile && phone());
    multiselect.setAttribute("aria-expanded", "false");
    const elements = Array.from(
      multiselect.querySelectorAll<HTMLElement>(
        "li[data-accidents-nationality-code]"
      )
    );
    return {
      multiselect,
      input,
      mobile,
      elements,
      visible: elements,
      scrollbar: null,
      container: multiselect.closest<HTMLElement>(".placeholder-container")!,
      tags: multiselect.querySelector<HTMLElement>(".multiselect__tags")!,
      list: multiselect.querySelector<HTMLElement>(
        ".multiselect__content-wrapper"
      )!,
      ul: multiselect.querySelector<HTMLElement>(".multiselect__content")!,
      panel: multiselect.querySelector<HTMLElement>(".__panel")!,
      emptyRows: Array.from(
        multiselect.querySelectorAll<HTMLElement>(
          ".multiselect__content > li:not([data-accidents-nationality-code])"
        )
      ),
    };
  };
  const desktop = viewFor(main);

  const error = (show: boolean) => {
    desktop.container.classList.toggle("error", show);
    desktop.input.setAttribute("aria-invalid", String(show));
    const parent = desktop.container.parentElement!;
    let message = parent.querySelector<HTMLElement>(
      ":scope > .error-input-message"
    );
    if (show && !message) {
      message = document.createElement("div");
      message.className = "error-input-message";
      message.setAttribute("data-v-17812b4f", "");
      parent.append(message);
    }
    if (show && message)
      message.textContent = ` ${requiredCopy[context.locale]} `;
    else message?.remove();
  };
  const labelFor = (code: string | null) =>
    ACCIDENTS_NATIONALITIES[context.locale].find(option => option.code === code)
      ?.label ?? "";
  const renderClosed = (view: SelectView) => {
    view.scrollbar?.dispose();
    view.scrollbar = null;
    view.multiselect.classList.remove(
      "multiselect--active",
      "select-position-top"
    );
    view.multiselect.classList.toggle("has-value", selected !== null);
    view.multiselect.classList.toggle("acceptInp", selected !== null);
    view.multiselect.setAttribute("aria-expanded", "false");
    view.input.removeAttribute("aria-activedescendant");
    view.input.value = "";
    view.input.setAttribute(
      "style",
      "width: 0px; padding: 0px; position: absolute;"
    );
    view.list.style.display = "none";
    view.tags
      .querySelectorAll(".multiselect__single,.multiselect__placeholder")
      .forEach(element => element.remove());
    const span = document.createElement("span");
    span.className = selected
      ? "multiselect__single"
      : "multiselect__placeholder";
    span.textContent = selected ? labelFor(selected) : "  ";
    if (selected) {
      span.setAttribute("data-private", "true");
      span.setAttribute("data-hj-suppress", "");
    }
    view.tags.append(span);
  };
  const unlock = () => {
    if (!bodyLock) return;
    if (!bodyLock.hadClass) document.body.classList.remove("overflow-off");
    if (bodyLock.overflow)
      document.body.style.setProperty(
        "overflow",
        bodyLock.overflow,
        bodyLock.priority
      );
    else document.body.style.removeProperty("overflow");
    bodyLock = null;
  };
  const close = () => {
    if (closing) return;
    closing = true;
    const current = active;
    active = null;
    if (current) {
      renderClosed(current);
      current.input.blur();
    }
    popup?.remove();
    popup = null;
    renderClosed(desktop);
    unlock();
    closing = false;
  };
  const highlight = (view: SelectView) => {
    view.elements.forEach(element => {
      const option = element.querySelector<HTMLElement>(
        ".multiselect__option"
      )!;
      option.classList.toggle(
        "multiselect__option--highlight",
        element === view.visible[pointer]
      );
      option.classList.toggle(
        "multiselect__option--selected",
        element.dataset.accidentsNationalityCode === selected
      );
      element.setAttribute(
        "aria-selected",
        String(element.dataset.accidentsNationalityCode === selected)
      );
    });
    const item = view.visible[pointer];
    if (item?.id) view.input.setAttribute("aria-activedescendant", item.id);
    else view.input.removeAttribute("aria-activedescendant");
  };
  const filter = (view: SelectView) => {
    const allowed = new Set(
      accidentsNationalityOptions(context.locale, view.input.value).map(
        option => option.code
      )
    );
    view.visible = view.elements.filter(element =>
      allowed.has(element.dataset.accidentsNationalityCode!)
    );
    // Source show-no-results=false: both native fallback rows stay hidden.
    view.emptyRows.forEach(element => (element.style.display = "none"));
    view.ul.replaceChildren(...view.visible, ...view.emptyRows);
    pointer = 0;
    pointerDirty = false;
    view.panel.scrollTop = 0;
    view.ul.scrollTop = 0;
    view.scrollbar?.update();
    highlight(view);
  };
  const openView = (view: SelectView) => {
    active = view;
    view.multiselect.classList.add("multiselect--active");
    view.multiselect.setAttribute("aria-expanded", "true");
    view.input.setAttribute("style", "width: 70%; padding: 20px 0px 0px;");
    view.tags
      .querySelectorAll<HTMLElement>(
        ".multiselect__single,.multiselect__placeholder"
      )
      .forEach(element => (element.style.display = "none"));
    view.list.style.display = "";
    // Source BaseSelect moves the list above only in its native 0..310px gap.
    const gap =
      window.innerHeight - view.container.getBoundingClientRect().bottom;
    view.multiselect.classList.toggle(
      "select-position-top",
      gap >= 0 && gap <= 310
    );
    filter(view);
    view.scrollbar = installAccidentsNationalityScrollbar(view.panel);
    view.input.focus();
  };
  const open = () => {
    if (disposed || active) return;
    if (phone() && mobileTemplate) {
      const fragment = mobileTemplate.content.cloneNode(
        true
      ) as DocumentFragment;
      popup = fragment.querySelector<HTMLElement>(".mobile-select");
      if (!popup) return;
      root.append(fragment);
      bodyLock = {
        overflow: document.body.style.overflow,
        priority: document.body.style.getPropertyPriority("overflow"),
        hadClass: document.body.classList.contains("overflow-off"),
      };
      document.body.classList.add("overflow-off");
      document.body.style.overflow = "hidden";
      const mobileView = viewFor(
        popup.querySelector<HTMLElement>(".multiselect")!,
        true
      );
      openView(mobileView);
    } else openView(desktop);
  };
  const choose = (element: HTMLElement) => {
    const code = element.dataset.accidentsNationalityCode ?? null;
    if (!accidentsNationalityValid(context.locale, code) || code === selected)
      return;
    selected = code;
    error(false);
    close();
  };
  const proceed = () => {
    close();
    if (!accidentsNationalityValid(context.locale, selected)) {
      error(true);
      return;
    }
    // Kept only in the temporary in-memory flow session for the quote list.
    saveAccidentsNationality(context.locale, selected!);
    context.navigate(accidentsNationalityIdPath(context.locale));
  };
  const onMouseDown = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("[data-accidents-nationality-code]")) {
      event.preventDefault();
      return;
    }
    const field = target.closest(".placeholder-container");
    if (field && form.contains(field) && !(target === active?.input)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      open();
    }
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const option = target.closest<HTMLElement>(
      "[data-accidents-nationality-code]"
    );
    if (option && (form.contains(option) || popup?.contains(option))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      choose(option);
      return;
    }
    if (target.closest('[data-local-action="accidents-nationality-close"]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      return;
    }
    if (target.closest("button.mainBtn") && form.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      proceed();
      return;
    }
    if (target.closest(".placeholder-container") && form.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      open();
    }
  };
  const onInput = (event: Event) => {
    if (active && event.target === active.input) filter(active);
  };
  const onFocus = (event: FocusEvent) => {
    if (event.target === desktop.input && !active && !closing) open();
  };
  const onBlur = (event: FocusEvent) => {
    if (active && event.target === active.input && !closing) close();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!(event.target instanceof Element)) return;
    if (
      event.target.closest(
        '[data-local-action="accidents-nationality-close"]'
      ) &&
      ["Enter", " "].includes(event.key)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      return;
    }
    const view = active;
    if (!view || event.target !== view.input) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      return;
    }
    if (event.key === "Tab") {
      if (pointerDirty && view.visible[pointer]) choose(view.visible[pointer]);
      else close();
      return;
    }
    if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      pointer = Math.max(
        0,
        Math.min(
          view.visible.length - 1,
          pointer + (event.key === "ArrowDown" ? 1 : -1)
        )
      );
      pointerDirty = true;
      highlight(view);
      // Native VueMultiselect pointer scrolling uses its 40px optionHeight,
      // even though source CSS gives these country rows56px.
      const position = pointer * 40;
      const scroll = accidentsNationalityScrollTarget(view.panel);
      if (
        event.key === "ArrowDown" &&
        scroll.scrollTop <= position - (8.4 - 1) * 40
      )
        scroll.scrollTop = position - (8.4 - 1) * 40;
      if (event.key === "ArrowUp" && scroll.scrollTop >= position)
        scroll.scrollTop = position;
    } else if (event.key === "Enter") {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (view.visible[pointer]) choose(view.visible[pointer]);
    }
  };
  const onSubmit = (event: SubmitEvent) => {
    if (event.target !== form) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    proceed();
  };
  const onOutside = (event: MouseEvent) => {
    if (
      active &&
      event.target instanceof Node &&
      !active.container.contains(event.target) &&
      !popup?.contains(event.target)
    )
      close();
  };
  renderClosed(desktop);
  root.addEventListener("mousedown", onMouseDown, true);
  root.addEventListener("click", onClick, true);
  root.addEventListener("input", onInput, true);
  root.addEventListener("focusin", onFocus, true);
  root.addEventListener("focusout", onBlur, true);
  root.addEventListener("keydown", onKeyDown, true);
  root.addEventListener("submit", onSubmit, true);
  document.addEventListener("mousedown", onOutside);
  return () => {
    disposed = true;
    close();
    selected = null;
    root.removeEventListener("mousedown", onMouseDown, true);
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("input", onInput, true);
    root.removeEventListener("focusin", onFocus, true);
    root.removeEventListener("focusout", onBlur, true);
    root.removeEventListener("keydown", onKeyDown, true);
    root.removeEventListener("submit", onSubmit, true);
    document.removeEventListener("mousedown", onOutside);
    form.innerHTML = initialMarkup;
  };
}
