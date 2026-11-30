import type { LifeClassicFlowPlansContext } from "./life-classic-flow-plans-controls";
import { installLifeClassicDatepicker } from "./life-classic-datepicker";
import { installLifeClassicPersonalFilePicker } from "./life-classic-personal-file-picker";
import { personalDetailsOptions } from "./life-classic-personal-options";
import { lifeClassicLimitOptions } from "./life-classic-limit-cover-reference";
import {
  isLifeClassicPersonalDetailsRoute,
  lifeClassicLimitsPreviewPath,
  lifeClassicReferenceSelection,
  lifeClassicWorkInfoPreviewPath,
} from "./life-classic-reference-flow";
import {
  PERSONAL_DETAILS_REFERENCE_TOTAL,
  parsePersonalPolicyDate,
  personalPolicyDateLabel,
  personalPolicyPeriodLabel,
  personalPolicyValidityLabel,
  qatarCalendarToday,
} from "./life-classic-personal-reference";

const installed = new WeakMap<HTMLElement, () => void>();
const selector = 'main[data-product-id="life-classic-flow-personal-details"]';
const menuKinds = ["maritalStatus", "nationality"] as const;

/** Local controls only. No provider request or persistent personal state. */
export function installLifeClassicPersonalDetailsControls(
  root: HTMLElement,
  context: LifeClassicFlowPlansContext
): () => void {
  installed.get(root)?.();
  if (!isLifeClassicPersonalDetailsRoute(context.route)) return () => {};
  const scope = root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
  if (!scope) return () => {};
  const cleanupFilePicker = installLifeClassicPersonalFilePicker(
    scope,
    context.locale
  );
  const restorers: Array<() => void> = [];
  const rememberAttribute = (element: Element, name: string) => {
    const value = element.getAttribute(name);
    restorers.push(() => {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    });
  };
  const rememberText = (element: HTMLElement | null) => {
    if (!element) return;
    const text = element.textContent;
    restorers.push(() => (element.textContent = text));
  };
  scope
    .querySelectorAll<HTMLElement>(
      "[data-local-personal-menu], [data-local-personal-select], [data-local-personal-option], [data-local-summary-cover], [data-local-summary-cover-panel], .ds-base-radio-button"
    )
    .forEach(element => {
      for (const attribute of [
        "hidden",
        "aria-expanded",
        "aria-selected",
        "aria-checked",
        "data-selected-value",
        "class",
      ])
        rememberAttribute(element, attribute);
    });
  scope
    .querySelectorAll<HTMLElement>("[data-local-personal-select-label]")
    .forEach(rememberText);
  const fields = [
    ...scope.querySelectorAll<HTMLInputElement>("[data-local-personal-field]"),
  ].filter(field =>
    ["fullName", "email"].includes(field.dataset.localPersonalField ?? "")
  );
  const genders = [
    ...scope.querySelectorAll<HTMLInputElement>(
      "input[data-local-personal-gender]"
    ),
  ];
  const consent = scope.querySelector<HTMLInputElement>(
    "input[data-local-personal-consent]"
  );
  const dateInput = scope.querySelector<HTMLInputElement>(
    "input[data-local-personal-date]"
  );
  const searches = [
    ...scope.querySelectorAll<HTMLInputElement>(
      "input[data-local-personal-search]"
    ),
  ];
  const ordinary = [
    ...fields,
    ...genders,
    ...searches,
    ...(consent ? [consent] : []),
  ];
  const disabled = ordinary.map(field => field.disabled);
  ordinary.forEach(field => {
    for (const attribute of ["readonly", "data-private", "autocomplete"])
      rememberAttribute(field, attribute);
    field.disabled = false;
    field.dataset.private = "true";
    field.setAttribute("autocomplete", "off");
  });
  fields.forEach(field => (field.readOnly = false));
  searches.forEach(field => (field.readOnly = false));
  const localLists: HTMLElement[] = [];
  menuKinds.forEach(kind => {
    const menu = scope.querySelector<HTMLElement>(
      `[data-local-personal-menu="${kind}"]`
    );
    if (!menu) return;
    rememberAttribute(menu, "data-source-options");
    menu.dataset.sourceOptions = "anonymous-public-local-snapshot";
    const list = document.createElement("div");
    list.className = "ds-base-dropdown__inner";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", menu.getAttribute("aria-label") ?? kind);
    personalDetailsOptions(kind, context.locale).forEach((item, index) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "ds-dropdown-option text-medium";
      option.dataset.localPersonalOption = kind;
      option.dataset.value = item.value;
      option.dataset.label = item.title;
      option.dataset.searchText = item.searchText;
      option.dataset.sourceIndex = String(index);
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      option.textContent = item.title;
      list.append(option);
    });
    menu.append(list);
    localLists.push(list);
  });

  const plan = scope.querySelector<HTMLElement>("[data-local-summary-plan]");
  rememberText(plan);
  if (plan) {
    const label = {
      basic: { ar: "الخطة الأساسية", en: "Basic plan" },
      plus: { ar: "خطة بلس", en: "Plus plan" },
      ideal: { ar: "الخطة المثالية", en: "Ideal plan" },
      full: { ar: "الخطة المتكاملة", en: "Full plan" },
    }[lifeClassicReferenceSelection().limit];
    plan.textContent = label[context.locale];
  }
  const total = scope.querySelector<HTMLElement>("[data-local-summary-total]");
  rememberText(total);
  if (total) {
    rememberAttribute(total, "data-reference-status");
    const selection = lifeClassicReferenceSelection();
    // Classic Plus (655) is the screenshot total; others follow the limits row.
    const price =
      lifeClassicLimitOptions[selection.plan][selection.limit]?.price ??
      PERSONAL_DETAILS_REFERENCE_TOTAL;
    total.textContent = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price);
    total.dataset.referenceStatus = "selected-limit-reference";
  }
  const dateSummary = scope.querySelector<HTMLElement>(
    "[data-local-summary-dates]"
  );
  rememberText(dateSummary);
  let selectedDate = qatarCalendarToday();
  const policyMin = new Date(selectedDate);
  const maxDays = Number(dateInput?.getAttribute("data-source-date-max-days"));
  const hasPolicyBounds =
    Boolean(dateInput?.hasAttribute("data-source-date-max-days")) &&
    maxDays === 364;
  const policyMax = new Date(
    policyMin.getFullYear(),
    policyMin.getMonth(),
    policyMin.getDate() + 364
  );
  const renderDates = () => {
    if (dateInput)
      dateInput.value = personalPolicyDateLabel(selectedDate, context.locale);
    const footer = scope.querySelector<HTMLElement>(
      "[data-local-calendar-footer]"
    );
    if (footer)
      footer.textContent = personalPolicyValidityLabel(
        selectedDate,
        context.locale
      );
    if (dateSummary)
      dateSummary.textContent = personalPolicyPeriodLabel(
        selectedDate,
        context.locale
      );
  };
  renderDates();
  let cleanupCalendar = () => {};
  if (dateInput) {
    for (const attribute of [
      "disabled",
      "readonly",
      "autocomplete",
      "data-private",
    ])
      rememberAttribute(dateInput, attribute);
    dateInput.disabled = false;
    dateInput.readOnly = !hasPolicyBounds;
    dateInput.setAttribute("autocomplete", "off");
    dateInput.dataset.private = "true";
    if (hasPolicyBounds) {
      const min = policyMin;
      const max = policyMax;
      cleanupCalendar = installLifeClassicDatepicker(scope, dateInput, {
        locale: context.locale,
        scopeSelector: selector,
        bounds: { min, max },
        relativeToDate: min,
        defaultDate: selectedDate,
        parse: value =>
          parsePersonalPolicyDate(value, context.locale, min, max),
        format: value => personalPolicyDateLabel(value, context.locale),
        calendarLabel:
          context.locale === "ar"
            ? "تاريخ بداية التأمين"
            : "Insurance start date",
        footerText: () =>
          personalPolicyValidityLabel(selectedDate, context.locale),
      });
    }
  }

  let activeMenu: string | null = null;
  const closeMenus = () => {
    menuKinds.forEach(kind => {
      scope
        .querySelector<HTMLElement>(`[data-local-personal-menu="${kind}"]`)
        ?.setAttribute("hidden", "");
      scope
        .querySelector<HTMLElement>(`[data-local-personal-select="${kind}"]`)
        ?.setAttribute("aria-expanded", "false");
    });
    searches.forEach(field => (field.value = ""));
    scope
      .querySelectorAll<HTMLElement>("[data-local-personal-option]")
      .forEach(option => (option.hidden = false));
    activeMenu = null;
  };
  closeMenus();
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };
  const advanceToWorkInfo = () =>
    context.navigate(lifeClassicWorkInfoPreviewPath(context.locale));
  const click = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !scope.contains(target)) return;
    if (target.closest("[data-local-personal-back]")) {
      stop(event);
      context.navigate(lifeClassicLimitsPreviewPath(context.locale));
      return;
    }
    if (target.closest("[data-local-personal-continue]")) {
      stop(event);
      advanceToWorkInfo();
      return;
    }
    const option = target.closest<HTMLElement>("[data-local-personal-option]");
    if (option) {
      const kind = option.dataset.localPersonalOption;
      if (
        !menuKinds.includes(kind as (typeof menuKinds)[number]) ||
        !option.hasAttribute("data-value")
      )
        return;
      stop(event);
      const label = scope.querySelector<HTMLElement>(
        `[data-local-personal-select-label="${kind}"]`
      );
      if (label)
        label.textContent =
          option.dataset.label ?? option.textContent?.trim() ?? "";
      scope
        .querySelectorAll<HTMLElement>(`[data-local-personal-option="${kind}"]`)
        .forEach(item =>
          item.setAttribute("aria-selected", String(item === option))
        );
      const opener = scope.querySelector<HTMLElement>(
        `[data-local-personal-select="${kind}"]`
      );
      opener?.setAttribute("data-selected-value", option.dataset.value ?? "");
      closeMenus();
      opener?.focus();
      return;
    }
    const select = target.closest<HTMLElement>("[data-local-personal-select]");
    if (select) {
      stop(event);
      const kind = select.dataset.localPersonalSelect;
      const previous = activeMenu;
      closeMenus();
      if (
        !menuKinds.includes(kind as (typeof menuKinds)[number]) ||
        previous === kind
      )
        return;
      const menu = scope.querySelector<HTMLElement>(
        `[data-local-personal-menu="${kind}"]`
      );
      if (!menu || !menu.querySelector("[data-local-personal-option]")) {
        context.onNotice(
          context.locale === "ar"
            ? "خيارات هذه القائمة الخدمية لم تتوفر في المرجع العام؛ لم نضع خيارات تخمينية أو نرسل بيانات."
            : "These service-provided options are unavailable in the public reference; no guessed options or data submission is used."
        );
        return;
      }
      menu.removeAttribute("hidden");
      select.setAttribute("aria-expanded", "true");
      activeMenu = kind ?? null;
      const search = menu.querySelector<HTMLInputElement>(
        "[data-local-personal-search]"
      );
      (
        search ??
        menu.querySelector<HTMLElement>(
          '[aria-selected="true"], [data-local-personal-option]'
        )
      )?.focus();
      return;
    }
    const cover = target.closest<HTMLElement>("[data-local-summary-cover]");
    if (cover) {
      stop(event);
      const key = cover.dataset.localSummaryCover;
      if (key !== "sudden" && key !== "natural") return;
      const panel = scope.querySelector<HTMLElement>(
        `[data-local-summary-cover-panel="${key}"]`
      );
      if (!panel) return;
      const open = cover.getAttribute("aria-expanded") !== "true";
      cover.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
      return;
    }
    if (!target.closest("[data-local-personal-menu]")) closeMenus();
  };
  const input = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !scope.contains(target))
      return;
    if (searches.includes(target)) {
      const query = target.value.trim().toLocaleLowerCase(context.locale);
      const kind = target.dataset.localPersonalSearch;
      scope
        .querySelectorAll<HTMLElement>(`[data-local-personal-option="${kind}"]`)
        .forEach(option => {
          option.hidden = !(option.dataset.searchText ?? "")
            .toLocaleLowerCase(context.locale)
            .includes(query);
        });
      return;
    }
    if (genders.includes(target))
      genders.forEach(field => {
        const checked = field === target;
        field.checked = checked;
        const label = field.closest<HTMLElement>(".ds-base-radio-button");
        label?.classList.toggle("ds-base-radio-button--checked", checked);
        label?.setAttribute("aria-checked", String(checked));
      });
    if (target === dateInput) {
      const parsed = parsePersonalPolicyDate(
        dateInput.value,
        context.locale,
        policyMin,
        policyMax
      );
      if (parsed) {
        selectedDate = parsed;
        if (dateSummary)
          dateSummary.textContent = personalPolicyPeriodLabel(
            selectedDate,
            context.locale
          );
      }
    }
  };
  const completeDate = (event: Event) => {
    if (event.target !== dateInput || !dateInput || !hasPolicyBounds) return;
    const parsed = parsePersonalPolicyDate(
      dateInput.value,
      context.locale,
      policyMin,
      policyMax
    );
    if (parsed) selectedDate = parsed;
    renderDates();
  };
  const keydown = (event: KeyboardEvent) => {
    if (!(event.target instanceof Element) || !scope.contains(event.target))
      return;
    if (activeMenu && event.key === "Escape") {
      stop(event);
      const opener = scope.querySelector<HTMLElement>(
        `[data-local-personal-select="${activeMenu}"]`
      );
      closeMenus();
      opener?.focus();
    } else if (
      activeMenu &&
      ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
    ) {
      stop(event);
      const options = [
        ...scope.querySelectorAll<HTMLElement>(
          `[data-local-personal-option="${activeMenu}"]`
        ),
      ].filter(option => !option.hidden);
      const index = options.indexOf(
        scope.ownerDocument.activeElement as HTMLElement
      );
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? options.length - 1
            : Math.max(
                0,
                Math.min(
                  options.length - 1,
                  index + (event.key === "ArrowDown" ? 1 : -1)
                )
              );
      options[next]?.focus();
    } else if (activeMenu && event.key === "Tab") closeMenus();
  };
  const submit = (event: Event) => {
    if (!(event.target instanceof Element) || !scope.contains(event.target))
      return;
    stop(event);
    advanceToWorkInfo();
  };
  root.addEventListener("click", click, true);
  root.addEventListener("input", input, true);
  root.addEventListener("change", completeDate, true);
  root.addEventListener("focusout", completeDate, true);
  root.addEventListener("keydown", keydown);
  root.addEventListener("submit", submit, true);
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    cleanupCalendar();
    cleanupFilePicker();
    closeMenus();
    root.removeEventListener("click", click, true);
    root.removeEventListener("input", input, true);
    root.removeEventListener("change", completeDate, true);
    root.removeEventListener("focusout", completeDate, true);
    root.removeEventListener("keydown", keydown);
    root.removeEventListener("submit", submit, true);
    localLists.forEach(list => list.remove());
    restorers.reverse().forEach(restore => restore());
    fields.forEach(field => (field.value = ""));
    searches.forEach(field => (field.value = ""));
    ordinary.forEach((field, index) => {
      field.disabled = disabled[index];
      if (field.type === "radio" || field.type === "checkbox")
        field.checked = false;
    });
    if (dateInput) dateInput.value = "";
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
