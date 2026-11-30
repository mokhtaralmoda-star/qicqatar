import type { LifeClassicFlowPlansContext } from "./life-classic-flow-plans-controls";
import { lifeClassicCoverageCopy } from "./life-classic-coverage-markup";
import {
  workInfoOptions,
  type WorkInfoKind,
} from "./life-classic-work-options";
import {
  isLifeClassicWorkInfoRoute,
  lifeClassicKycInfoPreviewPath,
  lifeClassicPersonalDetailsPreviewPath,
} from "./life-classic-reference-flow";
import {
  workInfoReferencePeriod,
  workInfoReferenceTotalLabel,
} from "./life-classic-work-reference";

const installed = new WeakMap<HTMLElement, () => void>();
const selector = 'main[data-product-id="life-classic-flow-work-info"]';
const menuKinds = [
  "occupation",
  "sourceOfFund",
] as const satisfies readonly WorkInfoKind[];
const textKinds = [
  "employer",
  "workAddress",
  "sourceOfFundsDescription",
] as const;
const fieldKinds = [
  "professionCode",
  "employer",
  "workAddress",
  "sourceOfFundsCode",
  "sourceOfFundsDescription",
] as const;
const coverKeys = [
  "sudden",
  "repatriation",
  "disability",
  "natural",
  "transport",
] as const;

type TextKind = (typeof textKinds)[number];
type FieldKind = (typeof fieldKinds)[number];
type CoverKey = (typeof coverKeys)[number];
type TextControl = HTMLInputElement | HTMLTextAreaElement;

// Plus More-reference order differs from the landing dictionary's row order.
const publicCoverCopyIndex: Record<CoverKey, number> = {
  sudden: 0,
  repatriation: 2,
  disability: 3,
  natural: 1,
  transport: 4,
};

type LocalElement = HTMLElement & {
  value?: string;
  disabled?: boolean;
  readOnly?: boolean;
  maxLength?: number;
};

const isMenuKind = (value: string | undefined): value is WorkInfoKind =>
  menuKinds.includes(value as WorkInfoKind);

const isFieldKind = (value: string | undefined): value is FieldKind =>
  fieldKinds.includes(value as FieldKind);

const isTextKind = (value: string | undefined): value is TextKind =>
  textKinds.includes(value as TextKind);

const isCoverKey = (value: string | undefined): value is CoverKey =>
  coverKeys.includes(value as CoverKey);

const asElement = (target: EventTarget | null): HTMLElement | null => {
  if (!target || typeof (target as HTMLElement).closest !== "function")
    return null;
  return target as HTMLElement;
};

const isComposing = (event: Event): boolean =>
  Boolean((event as InputEvent).isComposing);

const workTextCharacter = /^[\p{L}\p{N} .\\-]$/u;

/** Source WorkInfo masks allow Unicode letters/digits plus space, period, hyphen, and backslash. */
export function filterLifeClassicWorkText(
  value: string,
  maxLength: number
): string {
  if (maxLength <= 0) return "";
  let filtered = "";
  for (const character of Array.from(value)) {
    if (!workTextCharacter.test(character)) continue;
    filtered += character;
    if (Array.from(filtered).length >= maxLength) break;
  }
  return filtered;
}

const addClass = (element: Element, className: string): void => {
  const classes = (element.getAttribute("class") ?? "")
    .split(/\s+/)
    .filter(Boolean);
  if (!classes.includes(className)) classes.push(className);
  element.setAttribute("class", classes.join(" "));
};

const removeClass = (element: Element, className: string): void => {
  const classes = (element.getAttribute("class") ?? "")
    .split(/\s+/)
    .filter(name => name && name !== className);
  element.setAttribute("class", classes.join(" "));
};

/** Local WorkInfo controls only. No lead, quote, application, or payment is created. */
export function installLifeClassicWorkInfoControls(
  root: HTMLElement,
  context: LifeClassicFlowPlansContext
): () => void {
  installed.get(root)?.();
  if (!isLifeClassicWorkInfoRoute(context.route)) return () => {};
  const scope = root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
  if (!scope) return () => {};

  const restores: Array<() => void> = [];
  const remembered = new WeakMap<Element, Set<string>>();
  const rememberAttribute = (element: Element, name: string): void => {
    let names = remembered.get(element);
    if (!names) {
      names = new Set<string>();
      remembered.set(element, names);
    }
    if (names.has(name)) return;
    names.add(name);
    const old = element.getAttribute(name);
    restores.push(() => {
      if (old === null) element.removeAttribute(name);
      else element.setAttribute(name, old);
    });
  };
  const rememberText = (element: HTMLElement): void => {
    const old = element.textContent;
    restores.push(() => (element.textContent = old));
  };
  const setHidden = (element: HTMLElement, hidden: boolean): void => {
    rememberAttribute(element, "hidden");
    element.hidden = hidden;
    if (hidden) element.setAttribute("hidden", "");
    else element.removeAttribute("hidden");
  };

  const textFields = Array.from(
    scope.querySelectorAll<TextControl>("[data-local-work-field]")
  ).filter(field => isTextKind(field.dataset.localWorkField));
  const searches = Array.from(
    scope.querySelectorAll<HTMLInputElement>("[data-local-work-search]")
  ).filter(search => isMenuKind(search.dataset.localWorkSearch));
  const selects = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-work-select]")
  ).filter(select => isMenuKind(select.dataset.localWorkSelect));
  const menus = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-work-menu]")
  ).filter(menu => isMenuKind(menu.dataset.localWorkMenu));
  const ordinary = [...textFields, ...searches];
  const ordinaryState = ordinary.map(field => ({
    field,
    disabled: Boolean(field.disabled),
    readOnly: Boolean(field.readOnly),
  }));
  const limits: Record<TextKind, number> = {
    employer: 50,
    workAddress: 190,
    sourceOfFundsDescription: 50,
  };

  ordinary.forEach(field => {
    for (const name of [
      "disabled",
      "readonly",
      "autocomplete",
      "data-private",
      "data-hj-suppress",
    ])
      rememberAttribute(field, name);
    field.disabled = false;
    field.removeAttribute("disabled");
    field.readOnly = false;
    field.removeAttribute("readonly");
    field.setAttribute("autocomplete", "off");
    field.setAttribute("data-private", "true");
    field.setAttribute("data-hj-suppress", "");
    const kind = field.dataset.localWorkField;
    if (isTextKind(kind)) {
      rememberAttribute(field, "maxlength");
      field.maxLength = limits[kind];
      field.setAttribute("maxlength", String(limits[kind]));
    }
  });

  const localLists: HTMLElement[] = [];
  for (const kind of menuKinds) {
    const menu = menus.find(item => item.dataset.localWorkMenu === kind);
    if (!menu) continue;
    rememberAttribute(menu, "hidden");
    rememberAttribute(menu, "data-source-options");
    menu.setAttribute("data-source-options", "anonymous-public-local-snapshot");
    menu
      .querySelectorAll<HTMLElement>("[data-local-work-option]")
      .forEach(option => option.remove());
    const list = menu.ownerDocument.createElement("div");
    list.className = "ds-base-dropdown__inner";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", menu.getAttribute("aria-label") ?? kind);
    workInfoOptions(kind, context.locale).forEach((item, index) => {
      const option = menu.ownerDocument.createElement("button");
      option.type = "button";
      option.className = "ds-dropdown-option text-medium";
      option.setAttribute("data-local-work-option", kind);
      option.setAttribute("value", item.value);
      option.setAttribute("data-value", item.value);
      option.setAttribute("data-label", item.title);
      option.setAttribute("data-search-text", item.searchText);
      option.setAttribute("data-source-index", String(index));
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      option.textContent = item.title;
      list.append(option);
    });
    menu.append(list);
    localLists.push(list);
    setHidden(menu, true);
  }

  const descriptionWrapper = scope.querySelector<HTMLElement>(
    "[data-local-work-description]"
  );
  if (descriptionWrapper) setHidden(descriptionWrapper, true);

  // The fixed five-cover Plus summary belongs to the independent screenshot reference.
  const independentSummaryPlan = { ar: "خطة بلس", en: "Plus plan" } as const;
  scope
    .querySelectorAll<HTMLElement>(
      "[data-local-work-summary-title], [data-local-work-summary-plan]"
    )
    .forEach(element => {
      rememberText(element);
      element.textContent = independentSummaryPlan[context.locale];
    });
  scope
    .querySelectorAll<HTMLElement>("[data-local-work-summary-total]")
    .forEach(element => {
      rememberText(element);
      rememberAttribute(element, "data-reference-status");
      element.textContent = workInfoReferenceTotalLabel();
      element.setAttribute(
        "data-reference-status",
        "independent-user-screenshot"
      );
    });
  const dateSummary = scope.querySelectorAll<HTMLElement>(
    "[data-local-work-summary-date], [data-local-work-summary-dates]"
  );
  dateSummary.forEach(element => {
    rememberText(element);
    element.textContent = workInfoReferencePeriod(context.locale);
  });

  const fillFieldMessage =
    context.locale === "ar" ? "املأ الحقل" : "Fill in the field";
  let activeMenu: WorkInfoKind | null = null;

  const openerFor = (kind: WorkInfoKind): HTMLElement | null =>
    selects.find(select => select.dataset.localWorkSelect === kind) ?? null;
  const menuFor = (kind: WorkInfoKind): HTMLElement | null =>
    menus.find(menu => menu.dataset.localWorkMenu === kind) ?? null;
  const searchFor = (kind: WorkInfoKind): HTMLInputElement | null =>
    searches.find(search => search.dataset.localWorkSearch === kind) ?? null;
  const optionSelector = (kind: WorkInfoKind): string =>
    `[data-local-work-option="${kind}"]`;
  const errorFor = (
    kind: FieldKind,
    control: HTMLElement | TextControl | null
  ): HTMLElement | null => {
    const direct = scope.querySelector<HTMLElement>(
      `[data-local-work-error="${kind}"]`
    );
    if (direct) return direct;
    const wrapper = control?.closest<HTMLElement>(
      ".ds-base-input__wrapper, .work-info__field, .work-info__select-field, [data-local-work-wrapper]"
    );
    return (
      wrapper?.querySelector<HTMLElement>("[data-local-work-error]") ?? null
    );
  };
  const controlFor = (kind: FieldKind): HTMLElement | TextControl | null => {
    if (kind === "professionCode") return openerFor("occupation");
    if (kind === "sourceOfFundsCode") return openerFor("sourceOfFund");
    return (
      textFields.find(field => field.dataset.localWorkField === kind) ?? null
    );
  };
  const wrapperFor = (
    control: HTMLElement | TextControl | null
  ): HTMLElement | null =>
    control?.closest<HTMLElement>(
      ".ds-base-input__wrapper, .work-info__field, .work-info__select-field, [data-local-work-wrapper]"
    ) ?? null;
  const setInvalid = (kind: FieldKind, invalid: boolean): void => {
    const control = controlFor(kind);
    if (control) {
      rememberAttribute(control, "aria-invalid");
      if (invalid) control.setAttribute("aria-invalid", "true");
      else control.removeAttribute("aria-invalid");
    }
    const wrapper = wrapperFor(control);
    if (wrapper) {
      rememberAttribute(wrapper, "class");
      if (invalid) addClass(wrapper, "ds-base-input__wrapper--error");
      else removeClass(wrapper, "ds-base-input__wrapper--error");
    }
    const error = errorFor(kind, control);
    if (!error) return;
    rememberAttribute(error, "hidden");
    if (invalid) {
      error.textContent = fillFieldMessage;
      error.removeAttribute("hidden");
    } else {
      error.textContent = "";
      error.setAttribute("hidden", "");
    }
  };
  const clearErrors = (): void => {
    fieldKinds.forEach(kind => setInvalid(kind, false));
  };
  clearErrors();

  const sourceCode = (): string =>
    openerFor("sourceOfFund")?.getAttribute("data-selected-value")?.trim() ??
    "";
  const descriptionField = (): TextControl | null =>
    textFields.find(
      field => field.dataset.localWorkField === "sourceOfFundsDescription"
    ) ?? null;
  const renderDescription = (): void => {
    const shown = sourceCode() === "06";
    if (descriptionWrapper) setHidden(descriptionWrapper, !shown);
    if (!shown) {
      const field = descriptionField();
      if (field) field.value = "";
      setInvalid("sourceOfFundsDescription", false);
    }
  };
  renderDescription();
  const normalizeTextField = (field: TextControl): void => {
    const kind = field.dataset.localWorkField;
    if (!isTextKind(kind)) return;
    const oldValue = field.value;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const nextValue = filterLifeClassicWorkText(oldValue, limits[kind]);
    if (nextValue === oldValue) return;
    const nextStart =
      start === null
        ? null
        : filterLifeClassicWorkText(oldValue.slice(0, start), limits[kind])
            .length;
    const nextEnd =
      end === null
        ? null
        : filterLifeClassicWorkText(oldValue.slice(0, end), limits[kind])
            .length;
    field.value = nextValue;
    if (
      nextStart !== null &&
      nextEnd !== null &&
      typeof field.setSelectionRange === "function"
    )
      field.setSelectionRange(nextStart, nextEnd);
  };

  const visibleOptions = (kind: WorkInfoKind): HTMLElement[] =>
    Array.from(
      scope.querySelectorAll<HTMLElement>(optionSelector(kind))
    ).filter(option => !option.hidden);
  const filterOptions = (kind: WorkInfoKind): void => {
    const query = (searchFor(kind)?.value ?? "")
      .trim()
      .toLocaleLowerCase(context.locale);
    scope
      .querySelectorAll<HTMLElement>(optionSelector(kind))
      .forEach(option => {
        const searchText = (
          option.getAttribute("data-search-text") ?? ""
        ).toLocaleLowerCase(context.locale);
        option.hidden = !searchText.includes(query);
      });
  };
  const closeMenus = (): void => {
    for (const kind of menuKinds) {
      const menu = menuFor(kind);
      const opener = openerFor(kind);
      if (menu) setHidden(menu, true);
      if (opener) {
        rememberAttribute(opener, "aria-expanded");
        opener.setAttribute("aria-expanded", "false");
      }
      const search = searchFor(kind);
      if (search) search.value = "";
      scope
        .querySelectorAll<HTMLElement>(optionSelector(kind))
        .forEach(option => {
          option.hidden = false;
        });
    }
    activeMenu = null;
  };
  const openMenu = (kind: WorkInfoKind): void => {
    const menu = menuFor(kind);
    const opener = openerFor(kind);
    if (!menu || !opener || !menu.querySelector(optionSelector(kind))) {
      context.onNotice(
        context.locale === "ar"
          ? "لم تتوفر خيارات هذه القائمة في المرجع العام؛ لم نستخدم خيارات تخمينية أو نرسل بيانات."
          : "These service options are unavailable in the public reference; no guessed options or data were used."
      );
      return;
    }
    closeMenus();
    setHidden(menu, false);
    rememberAttribute(opener, "aria-expanded");
    opener.setAttribute("aria-expanded", "true");
    activeMenu = kind;
    filterOptions(kind);
    searchFor(kind)?.focus();
  };
  closeMenus();

  const stop = (event: Event): void => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };
  const selectOption = (option: HTMLElement): void => {
    const kind = option.dataset.localWorkOption;
    if (!isMenuKind(kind)) return;
    const value =
      option.getAttribute("value") ?? option.getAttribute("data-value");
    if (value === null) return;
    const opener = openerFor(kind);
    if (!opener) return;
    const label = scope.querySelector<HTMLElement>(
      `[data-local-work-select-label="${kind}"]`
    );
    if (label)
      label.textContent =
        option.getAttribute("data-label") ?? option.textContent ?? "";
    opener.setAttribute("data-selected-value", value);
    scope.querySelectorAll<HTMLElement>(optionSelector(kind)).forEach(item => {
      item.setAttribute("aria-selected", String(item === option));
    });
    closeMenus();
    opener.focus();
    if (kind === "sourceOfFund") renderDescription();
    if (kind === "occupation") setInvalid("professionCode", false);
    if (kind === "sourceOfFund") setInvalid("sourceOfFundsCode", false);
  };

  const valueFor = (kind: FieldKind): string => {
    if (kind === "professionCode")
      return (
        openerFor("occupation")?.getAttribute("data-selected-value")?.trim() ??
        ""
      );
    if (kind === "sourceOfFundsCode") return sourceCode();
    return (
      textFields
        .find(field => field.dataset.localWorkField === kind)
        ?.value.trim() ?? ""
    );
  };
  const validate = (): boolean => {
    clearErrors();
    const invalid: FieldKind[] = [];
    if (!valueFor("professionCode")) invalid.push("professionCode");
    if (!valueFor("employer")) invalid.push("employer");
    if (valueFor("workAddress").length < 3) invalid.push("workAddress");
    if (!valueFor("sourceOfFundsCode")) invalid.push("sourceOfFundsCode");
    if (sourceCode() === "06" && !valueFor("sourceOfFundsDescription"))
      invalid.push("sourceOfFundsDescription");
    invalid.forEach(kind => setInvalid(kind, true));
    if (invalid.length) {
      const first = controlFor(invalid[0]);
      first?.focus();
    }
    return invalid.length === 0;
  };
  const continueLocally = (event: Event): void => {
    stop(event);
    if (!validate()) return;
    context.navigate(lifeClassicKycInfoPreviewPath(context.locale));
  };

  const covers = scope.querySelectorAll<HTMLElement>("[data-local-work-cover]");
  covers.forEach(cover => {
    const key = cover.dataset.localWorkCover;
    if (!isCoverKey(key)) return;
    scope
      .querySelectorAll<HTMLElement>(
        `[data-local-work-cover-description="${key}"]`
      )
      .forEach(description => {
        rememberText(description);
        description.textContent =
          lifeClassicCoverageCopy[context.locale].rows[
            publicCoverCopyIndex[key]
          ].description;
      });
    rememberAttribute(cover, "aria-expanded");
    cover.setAttribute("aria-expanded", "false");
    scope
      .querySelectorAll<HTMLElement>(`[data-local-work-cover-panel="${key}"]`)
      .forEach(panel => setHidden(panel, true));
  });

  const click = (event: MouseEvent): void => {
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    const back = target.closest("[data-local-work-back]");
    if (back && scope.contains(back)) {
      stop(event);
      context.navigate(lifeClassicPersonalDetailsPreviewPath(context.locale));
      return;
    }
    const continueButton = target.closest("[data-local-work-continue]");
    if (continueButton && scope.contains(continueButton)) {
      continueLocally(event);
      return;
    }
    const help = target.closest("[data-local-work-help]");
    if (help && scope.contains(help)) {
      stop(event);
      context.onNotice(
        context.locale === "ar"
          ? "طلب الدعم الأصلي غير مُرسل في النسخة المحلية؛ هذه رسالة مساعدة محلية آمنة فقط."
          : "The original support request is not submitted in this local version; this is only a safe local help notice."
      );
      return;
    }
    const option = target.closest<HTMLElement>("[data-local-work-option]");
    if (option && scope.contains(option)) {
      stop(event);
      selectOption(option);
      return;
    }
    const select = target.closest<HTMLElement>("[data-local-work-select]");
    if (select && scope.contains(select)) {
      const kind = select.dataset.localWorkSelect;
      if (!isMenuKind(kind)) return;
      stop(event);
      if (activeMenu === kind) closeMenus();
      else openMenu(kind);
      return;
    }
    const cover = target.closest<HTMLElement>("[data-local-work-cover]");
    if (cover && scope.contains(cover)) {
      const key = cover.dataset.localWorkCover;
      if (!isCoverKey(key)) return;
      stop(event);
      const panels = scope.querySelectorAll<HTMLElement>(
        `[data-local-work-cover-panel="${key}"]`
      );
      const open = cover.getAttribute("aria-expanded") !== "true";
      rememberAttribute(cover, "aria-expanded");
      cover.setAttribute("aria-expanded", String(open));
      panels.forEach(panel => setHidden(panel, !open));
      return;
    }
    if (!target.closest("[data-local-work-menu]")) closeMenus();
  };

  const input = (event: Event): void => {
    if (isComposing(event)) return;
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    const search = searches.find(item => item === target);
    if (search) {
      const kind = search.dataset.localWorkSearch;
      if (isMenuKind(kind)) filterOptions(kind);
      return;
    }
    const field = textFields.find(item => item === target);
    if (!field) return;
    const kind = field.dataset.localWorkField;
    if (!isTextKind(kind)) return;
    normalizeTextField(field);
    if (kind === "workAddress" && field.value.trim().length >= 3)
      setInvalid("workAddress", false);
    else if (kind !== "workAddress" && field.value.trim())
      setInvalid(kind, false);
  };
  const compositionEnd = (event: CompositionEvent): void => {
    const target = asElement(event.target);
    const field = textFields.find(item => item === target);
    if (field) {
      normalizeTextField(field);
      const kind = field.dataset.localWorkField;
      if (isTextKind(kind)) {
        if (kind === "workAddress" && field.value.trim().length >= 3)
          setInvalid("workAddress", false);
        else if (kind !== "workAddress" && field.value.trim())
          setInvalid(kind, false);
      }
    }
    const search = searches.find(item => item === target);
    const kind = search?.dataset.localWorkSearch;
    if (search && isMenuKind(kind)) filterOptions(kind);
  };
  const keydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing) return;
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    if (
      activeMenu &&
      ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
    ) {
      const inMenu = Boolean(target.closest("[data-local-work-menu]"));
      const inSearch = searches.some(search => search === target);
      if (!inMenu && !inSearch) return;
      const options = visibleOptions(activeMenu);
      if (!options.length) return;
      const current = options.indexOf(
        scope.ownerDocument.activeElement as HTMLElement
      );
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? options.length - 1
            : event.key === "ArrowDown"
              ? Math.min(options.length - 1, current < 0 ? 0 : current + 1)
              : Math.max(0, current < 0 ? options.length - 1 : current - 1);
      stop(event);
      options[next]?.focus();
      return;
    }
    if (activeMenu && event.key === "Escape") {
      stop(event);
      const opener = openerFor(activeMenu);
      closeMenus();
      opener?.focus();
      return;
    }
    // Native buttons own Enter/Space activation; only list navigation is custom.
    if (activeMenu && event.key === "Tab") closeMenus();
  };
  const change = (event: Event): void => {
    const target = asElement(event.target);
    const field = textFields.find(item => item === target);
    if (!field) return;
    const kind = field.dataset.localWorkField;
    if (!isTextKind(kind)) return;
    normalizeTextField(field);
    if (kind === "workAddress") {
      if (field.value.trim().length >= 3) setInvalid(kind, false);
    } else if (field.value.trim()) setInvalid(kind, false);
  };
  const documentClick = (event: MouseEvent): void => {
    const target = asElement(event.target);
    if (!target || !root.contains(target)) closeMenus();
  };
  const submit = (event: Event): void => {
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    continueLocally(event);
  };

  root.addEventListener("click", click, true);
  root.addEventListener("input", input, true);
  root.addEventListener("change", change, true);
  root.addEventListener("compositionend", compositionEnd, true);
  root.addEventListener("keydown", keydown, true);
  root.addEventListener("submit", submit, true);
  root.ownerDocument.addEventListener("click", documentClick, true);

  let cleaned = false;
  const cleanup = (): void => {
    if (cleaned) return;
    cleaned = true;
    root.removeEventListener("click", click, true);
    root.removeEventListener("input", input, true);
    root.removeEventListener("change", change, true);
    root.removeEventListener("compositionend", compositionEnd, true);
    root.removeEventListener("keydown", keydown, true);
    root.removeEventListener("submit", submit, true);
    root.ownerDocument.removeEventListener("click", documentClick, true);
    closeMenus();
    localLists.forEach(list => list.remove());
    ordinary.forEach(field => {
      field.value = "";
    });
    selects.forEach(select => {
      select.removeAttribute("data-selected-value");
      select.setAttribute("aria-expanded", "false");
    });
    scope
      .querySelectorAll<HTMLElement>("[data-local-work-select-label]")
      .forEach(label => (label.textContent = ""));
    scope
      .querySelectorAll<HTMLElement>("[data-local-work-error]")
      .forEach(error => {
        error.textContent = "";
        error.setAttribute("hidden", "");
      });
    const description = descriptionField();
    if (description) description.value = "";
    restores.reverse().forEach(restore => restore());
    ordinaryState.forEach(({ field, disabled, readOnly }) => {
      field.disabled = disabled;
      field.readOnly = readOnly;
    });
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
