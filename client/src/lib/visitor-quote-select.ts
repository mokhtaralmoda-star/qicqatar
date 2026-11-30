import {
  filterVisitorHolderCountries,
  positionVisitorHolderCountryDropdown,
  renderVisitorHolderCountryOptions,
  type VisitorHolderCountry,
} from "./visitor-holder-controls";
import { syncVisitorHolderInputFocus } from "./visitor-holder-native-state";

export type QuoteSelect = {
  value: () => VisitorHolderCountry | null;
  validate: () => boolean;
  cleanup: () => void;
};

/** Uses the same native country/select DOM renderer, not a browser select menu. */
export function installVisitorQuoteSelect(
  host: HTMLElement,
  name: string,
  label: string,
  options: VisitorHolderCountry[],
  locale: "ar" | "en",
  initialCode = ""
): QuoteSelect {
  const document = host.ownerDocument;
  const input = host.querySelector<HTMLInputElement>("input")!;
  host.dataset.nativeWidget = name;
  host.dataset.test = `${name}-select`;
  input.id = `visitor-quote-${locale}-${name}`;
  input.name = name;
  input.value = "";
  input.required = true;
  input.readOnly = false;
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-haspopup", "listbox");
  input.setAttribute("aria-expanded", "false");
  const fieldLabel = host.querySelector<HTMLLabelElement>("label");
  if (fieldLabel) {
    fieldLabel.textContent = label;
    fieldLabel.htmlFor = input.id;
  }
  let selected = options.find(item => item.code === initialCode) ?? null;
  let dropdown: HTMLElement | null = null;
  let highlighted = 0;
  const listeners: Array<[EventTarget, string, EventListener, boolean]> = [];
  const on = (
    target: EventTarget,
    event: string,
    fn: EventListener,
    capture = false
  ) => {
    target.addEventListener(event, fn, capture);
    listeners.push([target, event, fn, capture]);
  };
  const clearError = () => {
    host.querySelector("[data-local-quote-select-error]")?.remove();
    input.removeAttribute("aria-invalid");
    input
      .closest(".ds-base-input__wrapper")
      ?.classList.remove("ds-base-input__wrapper--error");
  };
  const sync = () => {
    input.value = selected?.desc ?? "";
    input.dataset.value = selected?.code ?? "";
    input.classList.toggle("ds-base-input__field--filled", Boolean(selected));
    host
      .querySelector(".ds-base-input")
      ?.classList.toggle("ds-base-input--filled", Boolean(selected));
    host
      .querySelector(".ds-base-input__label")
      ?.classList.toggle("ds-base-input__label--filled", Boolean(selected));
    clearError();
  };
  const close = () => {
    dropdown?.remove();
    dropdown = null;
    host
      .querySelector(".ds-base-select__arrow")
      ?.classList.remove("ds-base-select__arrow--active");
    input.setAttribute("aria-expanded", "false");
  };
  const filtered = () =>
    filterVisitorHolderCountries(options, selected ? "" : input.value, locale);
  const render = () => {
    if (!dropdown) return;
    const choices = filtered();
    highlighted = Math.min(
      Math.max(0, highlighted),
      Math.max(0, choices.length - 1)
    );
    renderVisitorHolderCountryOptions(
      dropdown,
      choices,
      selected?.code ?? null,
      document
    );
    dropdown
      .querySelectorAll<HTMLButtonElement>("[data-local-holder-country]")
      .forEach((button, index) => {
        button.dataset.localQuoteSelectOption =
          button.dataset.localHolderCountry!;
        button.removeAttribute("data-local-holder-country");
        button.tabIndex = index === highlighted ? 0 : -1;
        button.classList.toggle(
          "ds-dropdown-option--highlighted",
          index === highlighted
        );
      });
  };
  const choose = (code: string) => {
    selected = options.find(item => item.code === code) ?? null;
    sync();
    close();
    input.focus({ preventScroll: true });
  };
  const open = () => {
    clearError();
    if (!dropdown) {
      dropdown = document.createElement("div");
      dropdown.className = `ds-base-dropdown ds-base-dropdown--with-scroll ds-base-select__dropdown${locale === "ar" ? " ds-base-dropdown--rtl" : ""}`;
      dropdown.dataset.localQuoteSelectDropdown = name;
      dropdown.id = `visitor-quote-select-${locale}-${name}`;
      dropdown.setAttribute("role", "listbox");
      dropdown.setAttribute("aria-label", label);
      dropdown.setAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      const inner = document.createElement("div");
      inner.className = "ds-base-dropdown__inner";
      dropdown.append(inner);
      document.body.append(dropdown);
      input.setAttribute("aria-controls", dropdown.id);
      input.setAttribute("aria-expanded", "true");
      host
        .querySelector(".ds-base-select__arrow")
        ?.classList.add("ds-base-select__arrow--active");
    }
    positionVisitorHolderCountryDropdown(dropdown, host, locale);
    render();
  };
  on(
    host,
    "click",
    event => {
      event.preventDefault();
      event.stopPropagation();
      input.focus({ preventScroll: true });
      open();
    },
    true
  );
  on(input, "focus", () => syncVisitorHolderInputFocus(input, true));
  on(input, "blur", () => syncVisitorHolderInputFocus(input, false));
  on(input, "input", () => {
    selected = null;
    highlighted = 0;
    open();
  });
  on(
    document,
    "click",
    event => {
      if (!dropdown || !(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLElement>(
        "[data-local-quote-select-option]"
      );
      if (button && dropdown.contains(button)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        choose(button.dataset.localQuoteSelectOption!);
      } else if (
        !host.contains(event.target) &&
        !dropdown.contains(event.target)
      )
        close();
    },
    true
  );
  on(
    document,
    "keydown",
    ((event: KeyboardEvent) => {
      if (event.target !== input && !dropdown?.contains(event.target as Node))
        return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        input.focus();
        return;
      }
      if (["ArrowDown", "ArrowUp"].includes(event.key)) {
        event.preventDefault();
        open();
        const choices = filtered();
        highlighted = choices.length
          ? (highlighted +
              (event.key === "ArrowDown" ? 1 : -1) +
              choices.length) %
            choices.length
          : 0;
        render();
        dropdown
          ?.querySelectorAll<HTMLButtonElement>(
            "[data-local-quote-select-option]"
          )
          [highlighted]?.focus({ preventScroll: true });
      } else if (event.key === "Enter" && dropdown) {
        event.preventDefault();
        const item = filtered()[highlighted];
        if (item) choose(item.code);
      }
    }) as EventListener,
    true
  );
  const reposition = () => {
    if (dropdown) positionVisitorHolderCountryDropdown(dropdown, host, locale);
  };
  if (document.defaultView) {
    on(document.defaultView, "resize", reposition);
    on(document.defaultView, "scroll", reposition, true);
  }
  sync();
  return {
    value: () => (selected ? { ...selected } : null),
    validate: () => {
      if (selected) return true;
      clearError();
      input.setAttribute("aria-invalid", "true");
      input
        .closest(".ds-base-input__wrapper")
        ?.classList.add("ds-base-input__wrapper--error");
      const list = document.createElement("ul");
      list.className = "ds-errors-list text-small-regular";
      list.dataset.localQuoteSelectError = name;
      list.setAttribute("data-v-71767c25", "");
      list.setAttribute("data-v-aef2441b", "");
      const item = document.createElement("li");
      item.className = "ds-errors-list__item";
      item.setAttribute("data-v-71767c25", "");
      item.dataset.test = "ErrorsListItem";
      item.textContent = locale === "ar" ? "املأ الحقل" : "Fill in the field";
      list.append(item);
      host.append(list);
      input.focus({ preventScroll: true });
      return false;
    },
    cleanup: () => {
      close();
      listeners.forEach(([target, event, fn, capture]) =>
        target.removeEventListener(event, fn, capture)
      );
      input.value = "";
      delete input.dataset.value;
      selected = null;
      clearError();
    },
  };
}
