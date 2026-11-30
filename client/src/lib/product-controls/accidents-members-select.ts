import type { AccidentsLocale } from "./accidents";
import catalog from "./accidents-nationalities.json";
import membersCatalog from "./accidents-members-catalog.json";
import {
  accidentsNationalityScrollTarget,
  installAccidentsNationalityScrollbar,
  type NationalityScrollbar,
} from "./accidents-nationality-scroll";

export type AccidentsMemberSelectKind =
  | "relationCode"
  | "gender"
  | "nationalityCode";

export type AccidentsMemberSelectValues = Record<
  AccidentsMemberSelectKind,
  string | null
>;

export type AccidentsMemberRelation = {
  code: string;
  ar: string;
  en: string;
};

/** Public MemberForm order, with the worker relation omitted from family flow. */
export const ACCIDENTS_MEMBER_RELATIONS: readonly AccidentsMemberRelation[] =
  membersCatalog.ar.relations.map(option => ({
    code: option.code,
    ar: option.label,
    en: membersCatalog.en.relations.find(item => item.code === option.code)!
      .label,
  }));

export const ACCIDENTS_MEMBER_GENDERS = membersCatalog.ar.genders.map(
  option => ({
    code: option.code,
    ar: option.label,
    en: membersCatalog.en.genders.find(item => item.code === option.code)!
      .label,
  })
);

export const ACCIDENTS_MEMBER_NATIONALITIES = catalog;

export function accidentsMemberOptions(
  kind: AccidentsMemberSelectKind,
  locale: AccidentsLocale,
  search = ""
): readonly { code: string; label: string; flag?: string }[] {
  const query = search.trim().toLocaleLowerCase();
  if (kind === "relationCode")
    return ACCIDENTS_MEMBER_RELATIONS.map(option => ({
      code: option.code,
      label: option[locale],
    })).filter(option => option.label.toLocaleLowerCase().includes(query));
  if (kind === "gender")
    return ACCIDENTS_MEMBER_GENDERS.map(option => ({
      code: option.code,
      label: option[locale],
    })).filter(option => option.label.toLocaleLowerCase().includes(query));
  return ACCIDENTS_MEMBER_NATIONALITIES[locale]
    .filter(option => option.label.toLocaleLowerCase().includes(query))
    .map(option => ({ ...option }));
}

export function accidentsMemberSelectValid(
  kind: AccidentsMemberSelectKind,
  locale: AccidentsLocale,
  value: string | null
): boolean {
  return Boolean(
    value &&
      accidentsMemberOptions(kind, locale).some(option => option.code === value)
  );
}

export type AccidentsMemberSelectController = {
  getValue: (kind: AccidentsMemberSelectKind) => string | null;
  setError: (kind: AccidentsMemberSelectKind, text: string | null) => void;
  close: () => void;
  dispose: () => void;
};

export type AccidentsMemberSelectOptions = {
  locale: AccidentsLocale;
  initialValues: AccidentsMemberSelectValues;
  onChange: (kind: AccidentsMemberSelectKind, value: string | null) => void;
};

type SelectView = {
  kind: AccidentsMemberSelectKind;
  wrapper: HTMLElement;
  multiselect: HTMLElement;
  input: HTMLInputElement | null;
  list: HTMLElement;
  content: HTMLElement;
  rows: HTMLElement[];
  mobile: boolean;
  panel: HTMLElement;
  scrollbar?: NationalityScrollbar;
};

type BodyLock = {
  overflow: string;
  priority: string;
  hadClass: boolean;
};

const SELECT_KEYS: readonly AccidentsMemberSelectKind[] = [
  "relationCode",
  "gender",
  "nationalityCode",
];

function isPhoneUserAgent(agent: string): boolean {
  return /Android.*Mobile|iPhone|iPod|Windows Phone|IEMobile|BlackBerry|BB10|Opera Mini/i.test(
    agent
  );
}

function optionElement(row: HTMLElement): HTMLElement {
  return (
    row.matches(".multiselect__option")
      ? row
      : row.querySelector<HTMLElement>(".multiselect__option")
  ) as HTMLElement;
}

function rowForElement(element: Element): HTMLElement | null {
  const marked = element.closest<HTMLElement>("[data-accidents-member-code]");
  if (!marked) return null;
  return marked.matches("li,.multiselect__element")
    ? marked
    : (marked.closest<HTMLElement>("li,.multiselect__element") ?? marked);
}

function optionCode(row: HTMLElement): string | null {
  return (
    row.dataset.accidentsMemberCode ??
    row.querySelector<HTMLElement>("[data-accidents-member-code]")?.dataset
      .accidentsMemberCode ??
    null
  );
}

function setPrivate(element: HTMLElement): void {
  element.setAttribute("data-private", "true");
  element.setAttribute("data-hj-suppress", "");
}

function ensureOptionRows(
  kind: AccidentsMemberSelectKind,
  locale: AccidentsLocale,
  content: HTMLElement
): HTMLElement[] {
  const marked = Array.from(
    content.querySelectorAll<HTMLElement>("[data-accidents-member-code]")
  );
  const existing: HTMLElement[] = [];
  const seen = new Set<HTMLElement>();
  marked.forEach(element => {
    const row = rowForElement(element);
    if (row && !seen.has(row)) {
      seen.add(row);
      existing.push(row);
    }
  });
  const specs = accidentsMemberOptions(kind, locale);
  const byCode = new Map(existing.map(row => [optionCode(row), row]));
  const rows = specs.map((spec, index) => {
    const row = byCode.get(spec.code) ?? existing[index];
    if (row) {
      row.dataset.accidentsMemberCode = spec.code;
      row.setAttribute("role", "option");
      const option = optionElement(row);
      if (option) {
        option.dataset.accidentsMemberCode = spec.code;
        if (!option.textContent?.trim()) option.textContent = ` ${spec.label} `;
      }
      return row;
    }
    const document = content.ownerDocument;
    const created = document.createElement("li");
    created.className = "multiselect__element";
    created.dataset.accidentsMemberCode = spec.code;
    created.setAttribute("role", "option");
    const option = document.createElement("span");
    option.className = "multiselect__option";
    option.dataset.accidentsMemberCode = spec.code;
    option.textContent = ` ${spec.label} `;
    created.append(option);
    return created;
  });
  content.replaceChildren(...rows);
  return rows;
}

function setListDisplay(view: SelectView, visible: boolean): void {
  if (visible) view.list.style.removeProperty("display");
  else view.list.style.display = "none";
}

function selectedLabel(view: SelectView, selected: string | null): string {
  const row = view.rows.find(item => optionCode(item) === selected);
  return row ? (optionElement(row).textContent?.trim() ?? "") : "";
}

export function installAccidentsMemberSelectControls(
  root: HTMLElement,
  options: AccidentsMemberSelectOptions
): AccidentsMemberSelectController {
  const document = root.ownerDocument;
  const initialMarkup = root.innerHTML;
  const values: AccidentsMemberSelectValues = {
    relationCode: options.initialValues.relationCode,
    gender: options.initialValues.gender,
    nationalityCode: options.initialValues.nationalityCode,
  };
  const views = new Map<AccidentsMemberSelectKind, SelectView>();
  const inputSnapshots = new Map<
    HTMLInputElement,
    {
      value: string;
      readOnly: boolean;
      disabled: boolean;
      autocomplete: HTMLInputElement["autocomplete"];
    }
  >();
  let active: SelectView | null = null;
  let popup: HTMLElement | null = null;
  let bodyLock: BodyLock | null = null;
  let pointer = 0;
  let pointerDirty = false;
  let disposed = false;

  const wrapperFor = (kind: AccidentsMemberSelectKind): HTMLElement | null =>
    root.querySelector<HTMLElement>(`[data-accidents-member-select="${kind}"]`);

  const viewFor = (
    kind: AccidentsMemberSelectKind,
    wrapper: HTMLElement,
    mobile = false
  ): SelectView => {
    const multiselect = wrapper.matches(".multiselect")
      ? wrapper
      : (wrapper.querySelector<HTMLElement>(".multiselect") ?? wrapper);
    const input =
      kind === "nationalityCode"
        ? multiselect.querySelector<HTMLInputElement>(".multiselect__input")
        : null;
    const list =
      multiselect.querySelector<HTMLElement>(".multiselect__content-wrapper") ??
      multiselect;
    const content =
      multiselect.querySelector<HTMLElement>(".multiselect__content") ??
      (() => {
        const created = document.createElement("ul");
        created.className = "multiselect__content";
        created.setAttribute("role", "listbox");
        list.append(created);
        return created;
      })();
    const view: SelectView = {
      kind,
      wrapper,
      multiselect,
      input,
      list,
      content,
      rows: [],
      mobile,
      panel: multiselect.querySelector<HTMLElement>(".__panel") ?? list,
    };
    if (input && !inputSnapshots.has(input))
      inputSnapshots.set(input, {
        value: input.value,
        readOnly: input.readOnly,
        disabled: input.disabled,
        autocomplete: input.autocomplete,
      });
    if (!multiselect.hasAttribute("tabindex")) multiselect.tabIndex = 0;
    multiselect.setAttribute("role", "combobox");
    multiselect.setAttribute("aria-expanded", "false");
    if (input) {
      const phone = isPhoneUserAgent(globalThis.navigator?.userAgent ?? "");
      input.disabled = phone && !mobile;
      input.readOnly = false;
      input.autocomplete = "off";
      setPrivate(input);
      input.value = "";
    }
    multiselect.classList.toggle(
      "multiselect--disabled",
      isPhoneUserAgent(globalThis.navigator?.userAgent ?? "") && !mobile
    );
    view.rows = ensureOptionRows(kind, options.locale, content);
    if (kind === "nationalityCode")
      view.scrollbar = installAccidentsNationalityScrollbar(view.panel);
    return view;
  };

  SELECT_KEYS.forEach(kind => {
    const wrapper = wrapperFor(kind);
    if (wrapper) views.set(kind, viewFor(kind, wrapper));
  });

  const lockBody = () => {
    if (bodyLock) return;
    bodyLock = {
      overflow: document.body.style.overflow,
      priority: document.body.style.getPropertyPriority("overflow"),
      hadClass: document.body.classList.contains("overflow-off"),
    };
    document.body.classList.add("overflow-off");
    document.body.style.setProperty("overflow", "hidden");
  };

  const unlockBody = () => {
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

  const setSelectedClasses = (view: SelectView, visibleRows = view.rows) => {
    const selected = values[view.kind];
    view.rows.forEach(row => {
      const code = optionCode(row);
      const option = optionElement(row);
      const isVisible = visibleRows.includes(row);
      row.hidden = !isVisible;
      row.setAttribute("aria-selected", String(code === selected));
      option.classList.toggle(
        "multiselect__option--selected",
        code === selected
      );
      option.classList.toggle(
        "multiselect__option--highlight",
        row === visibleRows[pointer]
      );
    });
    const highlighted = visibleRows[pointer];
    if (highlighted) {
      const id = highlighted.id || `accidents-member-${view.kind}-${pointer}`;
      highlighted.id = id;
      view.multiselect.setAttribute("aria-activedescendant", id);
    } else view.multiselect.removeAttribute("aria-activedescendant");
  };

  const renderClosed = (view: SelectView) => {
    view.multiselect.classList.remove("multiselect--active");
    view.multiselect.classList.toggle("has-value", Boolean(values[view.kind]));
    view.multiselect.classList.toggle("acceptInp", Boolean(values[view.kind]));
    view.multiselect.setAttribute("aria-expanded", "false");
    view.multiselect.removeAttribute("aria-activedescendant");
    if (view.input) {
      view.input.value = "";
      view.input.removeAttribute("aria-activedescendant");
      view.input.style.width = "0px";
      view.input.style.padding = "0px";
      view.input.style.position = "absolute";
    }
    setListDisplay(view, false);
    const tags =
      view.multiselect.querySelector<HTMLElement>(".multiselect__tags");
    if (tags) {
      tags
        .querySelectorAll<HTMLElement>(
          ".multiselect__single,.multiselect__placeholder"
        )
        .forEach(node => node.remove());
      const tag = document.createElement("span");
      tag.className = values[view.kind]
        ? "multiselect__single"
        : "multiselect__placeholder";
      tag.textContent = values[view.kind]
        ? selectedLabel(view, values[view.kind])
        : "  ";
      if (values[view.kind]) setPrivate(tag);
      tags.append(tag);
    }
    setSelectedClasses(view);
  };

  const close = () => {
    const current = active;
    active = null;
    if (current) {
      renderClosed(current);
      current.multiselect.blur();
      if (current.mobile) current.scrollbar?.dispose();
    }
    popup?.remove();
    popup = null;
    unlockBody();
    views.forEach(renderClosed);
  };

  const filter = (view: SelectView) => {
    const query = view.input?.value ?? "";
    const allowed = new Set(
      accidentsMemberOptions(view.kind, options.locale, query).map(
        item => item.code
      )
    );
    const visible = view.rows.filter(row => allowed.has(optionCode(row) ?? ""));
    pointer = Math.max(
      0,
      Math.min(
        Math.max(visible.length - 1, 0),
        visible.findIndex(row => optionCode(row) === values[view.kind])
      )
    );
    if (visible.length && !visible.includes(view.rows[pointer])) pointer = 0;
    pointerDirty = false;
    setSelectedClasses(view, visible);
    view.panel.scrollTop = 0;
    view.content.scrollTop = 0;
    view.scrollbar?.update();
  };

  const cloneRowsInto = (source: SelectView, target: SelectView) => {
    const clones = source.rows.map(row => row.cloneNode(true) as HTMLElement);
    target.content.replaceChildren(...clones);
    target.rows = clones;
    setSelectedClasses(target);
  };

  const mobileTemplate = () =>
    root.querySelector<HTMLTemplateElement>(
      "template[data-accidents-member-mobile], template[data-accidents-nationality-mobile]"
    );

  const openView = (base: SelectView) => {
    if (active) close();
    let view = base;
    const template = mobileTemplate();
    if (isPhoneUserAgent(globalThis.navigator?.userAgent ?? "") && template) {
      const fragment = template.content.cloneNode(true) as DocumentFragment;
      popup = fragment.querySelector<HTMLElement>(".mobile-select");
      const mobileWrapper = popup?.querySelector<HTMLElement>(
        `[data-accidents-member-select="${base.kind}"]`
      );
      const mobileMultiselect =
        popup?.querySelector<HTMLElement>(".multiselect");
      if (popup && (mobileWrapper || mobileMultiselect)) {
        const label = popup.querySelector<HTMLElement>(".multiselect__ph");
        if (label)
          label.textContent =
            base.multiselect.querySelector(".multiselect__ph")?.textContent ??
            "";
        const title = popup.querySelector<HTMLElement>(".mobile-select__title");
        if (title) title.textContent = label?.textContent ?? "";
        if (base.kind !== "nationalityCode")
          mobileMultiselect?.querySelector(".multiselect__input")?.remove();
        root.append(fragment);
        lockBody();
        view = viewFor(
          base.kind,
          mobileWrapper ?? (mobileMultiselect as HTMLElement),
          true
        );
        cloneRowsInto(base, view);
      } else popup = null;
    }
    active = view;
    if (!view.mobile) {
      const space =
        document.defaultView!.innerHeight -
        view.wrapper.getBoundingClientRect().bottom;
      view.wrapper.classList.toggle(
        "select-position-top",
        space >= 0 && space <= 310
      );
    }
    view.multiselect.classList.add("multiselect--active");
    view.multiselect.setAttribute("aria-expanded", "true");
    setListDisplay(view, true);
    if (view.input) {
      view.multiselect
        .querySelectorAll<HTMLElement>(
          ".multiselect__single,.multiselect__placeholder"
        )
        .forEach(tag => (tag.style.display = "none"));
      view.input.style.removeProperty("position");
      view.input.style.width = "70%";
      view.input.style.padding = "20px 0px 0px";
      view.input.focus();
      filter(view);
    } else {
      const currentIndex = view.rows.findIndex(
        row => optionCode(row) === values[view.kind]
      );
      pointer = currentIndex >= 0 ? currentIndex : 0;
      pointerDirty = false;
      setSelectedClasses(view);
      view.multiselect.focus({ preventScroll: true });
    }
    view.scrollbar?.update();
  };

  const viewForNode = (target: Element): SelectView | null => {
    if (active?.multiselect.contains(target)) return active;
    for (const view of views.values())
      if (view.multiselect.contains(target)) return view;
    return null;
  };

  const choose = (row: HTMLElement) => {
    if (!active) return;
    const code = optionCode(row);
    if (!code || !accidentsMemberSelectValid(active.kind, options.locale, code))
      return;
    values[active.kind] = code;
    setError(active.kind, null);
    options.onChange(active.kind, code);
    const base = views.get(active.kind);
    close();
    if (base) renderClosed(base);
  };

  const openForTarget = (target: Element) => {
    for (const view of views.values()) {
      if (view.wrapper.contains(target) || view.multiselect === target) {
        openView(view);
        return true;
      }
    }
    return false;
  };

  const setError = (
    kind: AccidentsMemberSelectKind,
    text: string | null
  ): void => {
    const view = views.get(kind);
    if (!view) return;
    const container =
      view.multiselect.closest<HTMLElement>(".placeholder-container") ??
      view.wrapper;
    const messageParent = container.parentElement ?? container;
    container.classList.toggle("error", text !== null);
    view.multiselect.setAttribute("aria-invalid", String(text !== null));
    const existing = messageParent.querySelector<HTMLElement>(
      ":scope > .error-input-message"
    );
    if (!text) {
      existing?.remove();
      return;
    }
    const message = existing ?? document.createElement("div");
    message.className = "error-input-message";
    message.setAttribute("data-v-17812b4f", "");
    message.setAttribute("role", "alert");
    message.textContent = ` ${text} `;
    if (!existing) messageParent.append(message);
  };

  const onMouseDown = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const row = target.closest<HTMLElement>("[data-accidents-member-code]");
    if (row && active?.multiselect.contains(row)) event.preventDefault();
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (
      popup?.contains(target) &&
      target.closest('[data-local-action="accidents-member-select-close"]')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      return;
    }
    const row = target.closest<HTMLElement>("[data-accidents-member-code]");
    if (row && active?.multiselect.contains(row)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      choose(rowForElement(row) ?? row);
      return;
    }
    if (active && active.multiselect.contains(target)) return;
    if (openForTarget(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  const onInput = (event: Event) => {
    if (active?.input && event.target === active.input) filter(active);
  };

  const onFocusIn = (event: FocusEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const view = viewForNode(target);
    if (view && !active) openView(view);
  };

  const onFocusOut = (event: FocusEvent) => {
    if (!active) return;
    const related = event.relatedTarget;
    if (
      related instanceof Node &&
      (active.multiselect.contains(related) ||
        Boolean(popup?.contains(related)))
    )
      return;
    queueMicrotask(() => {
      if (
        active &&
        document.activeElement !== active.multiselect &&
        document.activeElement !== active.input
      )
        close();
    });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (!active) {
      const view = viewForNode(target);
      if (view && ["Enter", " "].includes(event.key)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openView(view);
      }
      return;
    }
    if (target !== active.input && target !== active.multiselect) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      return;
    }
    const visible = active.rows.filter(row => !row.hidden);
    if (event.key === "Tab") {
      if (pointerDirty && visible[pointer]) choose(visible[pointer]);
      else close();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopImmediatePropagation();
      pointer = Math.max(
        0,
        Math.min(
          Math.max(visible.length - 1, 0),
          pointer + (event.key === "ArrowDown" ? 1 : -1)
        )
      );
      pointerDirty = true;
      setSelectedClasses(active, visible);
      const position = pointer * 40;
      const scroll = accidentsNationalityScrollTarget(active.panel);
      if (
        event.key === "ArrowDown" &&
        scroll.scrollTop <= position - (8.4 - 1) * 40
      )
        scroll.scrollTop = position - (8.4 - 1) * 40;
      if (event.key === "ArrowUp" && scroll.scrollTop >= position)
        scroll.scrollTop = position;
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (visible[pointer]) choose(visible[pointer]);
    }
  };

  const onOutside = (event: MouseEvent) => {
    if (!active || !(event.target instanceof Node)) return;
    if (
      !active.multiselect.contains(event.target) &&
      !active.wrapper.contains(event.target) &&
      !popup?.contains(event.target)
    )
      close();
  };

  views.forEach(renderClosed);
  root.addEventListener("mousedown", onMouseDown, true);
  root.addEventListener("click", onClick, true);
  root.addEventListener("input", onInput, true);
  root.addEventListener("focusin", onFocusIn, true);
  root.addEventListener("focusout", onFocusOut, true);
  root.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("mousedown", onOutside, true);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    close();
    root.removeEventListener("mousedown", onMouseDown, true);
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("input", onInput, true);
    root.removeEventListener("focusin", onFocusIn, true);
    root.removeEventListener("focusout", onFocusOut, true);
    root.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("mousedown", onOutside, true);
    inputSnapshots.forEach((snapshot, input) => {
      input.value = "";
      input.readOnly = snapshot.readOnly;
      input.disabled = snapshot.disabled;
      input.autocomplete = snapshot.autocomplete;
    });
    root.innerHTML = initialMarkup;
    views.forEach(view => view.scrollbar?.dispose());
    views.clear();
  };

  return {
    getValue: kind => values[kind],
    setError,
    close,
    dispose,
  };
}
