import {
  filterVisitorNormalNationalities,
  formatVisitorNormalDate,
  getVisitorNormalDefaultDuration,
  getVisitorNormalDurations,
  getVisitorNormalNationalities,
  getVisitorNormalPeriod,
  parseVisitorNormalDate,
  startOfVisitorDay,
  type VisitorNormalDuration,
  type VisitorNormalLocale,
  type VisitorNormalNationality,
} from "./visitor-normal-form";
import { installLifeClassicDatepicker } from "./life-classic-datepicker";
import { setVisitorFlowHandoff } from "./visitor-flow-context";

export type VisitorNormalControlContext = {
  locale: VisitorNormalLocale;
  onNotice: (text: string) => void;
  navigate?: (path: string) => void;
};

type VisitorNormalRoot = HTMLElement;

type DateEventDetail = {
  dataISO?: string;
  iso?: string;
  value?: string | Date;
  date?: string | Date;
};

const installedForms = new WeakMap<HTMLElement, () => void>();
const TECHNICAL_MAX_DATE = new Date(9999, 11, 31);

export function visitorNormalLocalNotice(locale: VisitorNormalLocale): string {
  return locale === "ar"
    ? "هذه معاينة محلية فقط؛ لم يتم إرسال طلب عرض سعر أو شراء التأمين."
    : "Local preview only; no quote or insurance request was sent.";
}

export function visitorNormalB2bNotice(locale: VisitorNormalLocale): string {
  return locale === "ar"
    ? "واجهة تأمين الشركات والمجموعات للزوار لم تُنقل بعد؛ لا نفتح منتجاً مختلفاً ولا نرسل بيانات."
    : "The visitors corporate/group insurance flow has not been copied yet; no unrelated product is opened and no data is submitted.";
}

function mainFor(root: VisitorNormalRoot): HTMLElement | null {
  return root.matches('main[data-product-id="visitors"]')
    ? root
    : root.querySelector<HTMLElement>('main[data-product-id="visitors"]');
}

function formFor(root: VisitorNormalRoot): HTMLElement | null {
  return root.matches("[data-local-visitor-normal-form]")
    ? root
    : root.querySelector<HTMLElement>("[data-local-visitor-normal-form]");
}

function isoDate(value: Date): string {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function isValidVisitorDate(value: Date | null, min: Date): value is Date {
  return Boolean(
    value &&
      !Number.isNaN(value.getTime()) &&
      value.getTime() >= min.getTime() &&
      value.getTime() <= TECHNICAL_MAX_DATE.getTime()
  );
}

function stopLocal(event: Event): void {
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
}

function findInput(
  form: HTMLElement,
  selector: string
): HTMLInputElement | null {
  return form.querySelector<HTMLInputElement>(selector);
}

function fieldWrapper(field: HTMLInputElement): HTMLElement | null {
  return field.closest<HTMLElement>(
    ".ds-base-input__wrapper, .ds-base-select, .ds-base-calendar"
  );
}

function sourceDateFromDetail(detail: unknown): Date | null {
  if (detail instanceof Date) return startOfVisitorDay(detail);
  if (typeof detail === "string") return parseVisitorNormalDate(detail);
  if (!detail || typeof detail !== "object") return null;
  const payload = detail as DateEventDetail;
  const candidate =
    payload.dataISO ?? payload.iso ?? payload.value ?? payload.date;
  if (candidate instanceof Date) return startOfVisitorDay(candidate);
  return typeof candidate === "string"
    ? parseVisitorNormalDate(candidate)
    : null;
}

function sourceDateFromInput(input: HTMLInputElement): Date | null {
  // The shared calendar changes value before dispatching input/change. A stale
  // data-iso must not override the newly chosen visible date.
  const dataIso =
    input.dataset.localDateIso ?? input.dataset.iso ?? input.dataset.dateIso;
  return parseVisitorNormalDate(input.value) ?? parseVisitorNormalDate(dataIso);
}

function setFieldError(
  form: HTMLElement,
  field: HTMLInputElement,
  message: string | null
): void {
  const wrapper = fieldWrapper(field);
  wrapper?.classList.toggle("ds-base-input__wrapper--error", Boolean(message));
  wrapper
    ?.querySelector<HTMLElement>(".ds-base-input__label")
    ?.classList.toggle("ds-base-input__label--error", Boolean(message));
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");

  const errorKey = field.dataset.localField ?? field.name;
  const current = form.querySelector<HTMLElement>(
    `[data-local-visitor-normal-error-for="${errorKey}"]`
  );
  if (!message) {
    current?.remove();
    return;
  }
  const error =
    current ??
    (() => {
      const element = form.ownerDocument.createElement("p");
      element.className = "ds-error text-small-regular";
      element.dataset.localVisitorNormalErrorFor = errorKey;
      field.closest(".ds-base-input")?.append(element);
      return element;
    })();
  error.textContent = message;
}

function clearFieldError(form: HTMLElement, field: HTMLInputElement): void {
  setFieldError(form, field, null);
}

function setDropdownVisibility(
  form: HTMLElement,
  kind: "duration" | "nationality" | null
): void {
  const dropdowns = Array.from(
    form.querySelectorAll<HTMLElement>("[data-local-dropdown]")
  );
  dropdowns.forEach(dropdown => {
    const active = kind !== null && dropdown.dataset.localDropdown === kind;
    dropdown.hidden = !active;
    dropdown.setAttribute("aria-hidden", String(!active));
    const owner = dropdown.closest<HTMLElement>(
      "[data-local-select-preview], .ds-base-select"
    );
    owner?.setAttribute("data-local-dropdown-open", String(active));
    owner
      ?.querySelector<HTMLInputElement>("input")
      ?.setAttribute("aria-expanded", String(active));
  });
  if (kind) {
    form.dataset.localDropdown = kind;
    form.dataset.localDropdownOpen = "true";
  } else {
    delete form.dataset.localDropdown;
    delete form.dataset.localDropdownOpen;
  }
}

function renderNationalityOptions(
  form: HTMLElement,
  values: readonly VisitorNormalNationality[],
  selectedCode: string | null
): void {
  const options = Array.from(
    form.querySelectorAll<HTMLElement>('[data-local-option="nationality"]')
  );
  const byCode = new Map(
    options.map(option => [option.dataset.code ?? "", option])
  );
  options.forEach(option => {
    const code = option.dataset.code ?? "";
    const visible = values.some(value => value.countryCode === code);
    option.hidden = !visible;
    option.setAttribute("aria-selected", String(code === selectedCode));
    option.classList.toggle(
      "ds-dropdown-option--selected",
      code === selectedCode
    );
  });
  // Search sorting is not just filtering: move the existing option nodes into
  // the exact returned source order, retaining their local event delegation.
  const container = options[0]?.parentElement;
  if (container)
    values.forEach(value => {
      const option = byCode.get(value.countryCode);
      if (option) container.append(option);
    });
}

function renderNationalityChips(
  form: HTMLElement,
  selectedCode: string | null
): void {
  form
    .querySelectorAll<HTMLElement>("[data-local-nationality-chip]")
    .forEach(chip => {
      chip.hidden = Boolean(selectedCode && chip.dataset.code === selectedCode);
    });
}

function renderDurationOptions(form: HTMLElement, selectedCode: string): void {
  form
    .querySelectorAll<HTMLElement>('[data-local-option="duration"]')
    .forEach(option => {
      const active = option.dataset.code === selectedCode;
      option.setAttribute("aria-selected", String(active));
      option.classList.toggle("ds-dropdown-option--selected", active);
    });
}

function durationByCode(
  durations: readonly VisitorNormalDuration[],
  code: string
): VisitorNormalDuration | null {
  return durations.find(duration => duration.code === code) ?? null;
}

function focusOption(
  form: HTMLElement,
  kind: "duration" | "nationality",
  index: number
): void {
  const options = Array.from(
    form.querySelectorAll<HTMLElement>(`[data-local-option="${kind}"]`)
  ).filter(option => !option.hidden);
  if (!options.length) return;
  const bounded = Math.max(0, Math.min(options.length - 1, index));
  options.forEach((option, optionIndex) => {
    option.tabIndex = optionIndex === bounded ? 0 : -1;
  });
  options[bounded].focus({ preventScroll: true });
  options[bounded].scrollIntoView({ block: "nearest" });
}

function applyDate(
  form: HTMLElement,
  input: HTMLInputElement,
  date: Date | null,
  locale: VisitorNormalLocale,
  state: {
    startDate: Date | null;
    durationCode: string;
    nationality: VisitorNormalNationality | null;
  },
  minDate: Date,
  updateInput = true
): boolean {
  if (!isValidVisitorDate(date, minDate)) return false;
  state.startDate = startOfVisitorDay(date);
  if (updateInput)
    input.value = formatVisitorNormalDate(state.startDate, locale);
  input.dataset.iso = isoDate(state.startDate);
  input.dataset.localDateIso = isoDate(state.startDate);
  clearFieldError(form, input);
  return true;
}

/**
 * Attach local interactions to an already-generated OCR-enabled VisitorsForm.
 * The form receives event listeners directly so it remains functional when the
 * parent teleports/reparents it between the hero and sticky target.
 */
export function installVisitorNormalControls(
  root: HTMLElement,
  context: VisitorNormalControlContext
): () => void {
  const form = formFor(root);
  if (!form) return () => {};
  installedForms.get(form)?.();

  const main =
    mainFor(root) ??
    form.closest<HTMLElement>('main[data-product-id="visitors"]') ??
    mainFor(form);
  const locale = context.locale;
  const dateInput = findInput(form, 'input[data-local-field="start-date"]');
  const durationInput = findInput(form, 'input[data-local-field="duration"]');
  const nationalityInput = findInput(
    form,
    'input[data-local-field="nationality"]'
  );
  const buyButton = form.querySelector<HTMLButtonElement>(
    '[data-test="buy-policy-button"]'
  );
  if (!dateInput || !durationInput || !nationalityInput || !buyButton)
    return () => {};

  const today = startOfVisitorDay(new Date());
  const durations = getVisitorNormalDurations(locale);
  const nationalities = getVisitorNormalNationalities(locale);
  const defaultDuration = getVisitorNormalDefaultDuration(locale);
  const state: {
    startDate: Date | null;
    durationCode: string;
    nationality: VisitorNormalNationality | null;
    openKind: "duration" | "nationality" | null;
    highlightedIndex: number;
  } = {
    startDate: today,
    durationCode:
      durationByCode(durations, "V60")?.code ?? defaultDuration.code,
    nationality: null,
    openKind: null,
    highlightedIndex: 0,
  };

  const initialAttributes = new Map<
    HTMLInputElement,
    Map<string, string | null>
  >();
  for (const field of [dateInput, durationInput, nationalityInput]) {
    const attributes = new Map<string, string | null>();
    for (const name of [
      "disabled",
      "readonly",
      "aria-disabled",
      "autocomplete",
      "data-private",
      "data-hj-suppress",
    ]) {
      attributes.set(name, field.getAttribute(name));
    }
    initialAttributes.set(field, attributes);
  }
  const initialBuyType = buyButton.getAttribute("type");
  const initialBuyAction = buyButton.getAttribute("data-local-action");
  let cleaned = false;

  const updateModel = () => {
    const duration = durationByCode(durations, state.durationCode);
    if (state.startDate && duration) {
      const period = getVisitorNormalPeriod(state.startDate, duration, locale);
      const start = form.querySelector<HTMLElement>(
        "[data-local-period-start]"
      );
      const end = form.querySelector<HTMLElement>("[data-local-period-end]");
      if (start) start.textContent = period.startText;
      if (end) end.textContent = period.endText;
    } else {
      const start = form.querySelector<HTMLElement>(
        "[data-local-period-start]"
      );
      const end = form.querySelector<HTMLElement>("[data-local-period-end]");
      if (start) start.textContent = "";
      if (end) end.textContent = "";
    }
    form.dataset.localDurationCode = state.durationCode;
    if (state.startDate) {
      form.dataset.localStartDate = isoDate(state.startDate);
    } else {
      delete form.dataset.localStartDate;
    }
    if (state.nationality) {
      form.dataset.localNationalityCountryCode = state.nationality.countryCode;
      form.dataset.localNationalityName = state.nationality.name;
      nationalityInput.dataset.countryCode = state.nationality.countryCode;
      nationalityInput.dataset.value = state.nationality.countryCode;
      nationalityInput.value = state.nationality.name;
    } else {
      delete form.dataset.localNationalityCountryCode;
      delete form.dataset.localNationalityName;
      delete nationalityInput.dataset.countryCode;
      delete nationalityInput.dataset.value;
    }
    fieldWrapper(nationalityInput)?.classList.toggle(
      "ds-base-input__wrapper--filled",
      Boolean(nationalityInput.value)
    );
    renderNationalityChips(form, state.nationality?.countryCode ?? null);
    renderDurationOptions(form, state.durationCode);
  };

  const closeDatepicker = () => {
    if (main?.querySelector("[data-local-datepicker]")) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    }
  };
  const positionDropdown = () => {
    if (!state.openKind) return;
    const input =
      state.openKind === "duration" ? durationInput : nationalityInput;
    const rect =
      fieldWrapper(input)?.getBoundingClientRect() ??
      input.getBoundingClientRect();
    const dropdown = form.querySelector<HTMLElement>(
      `[data-local-dropdown="${state.openKind}"]`
    );
    if (!dropdown) return;
    const gap = 8;
    const below = window.innerHeight - rect.bottom - gap - 16;
    const above = rect.top - gap - 16;
    const useAbove = below < 150 && above > below;
    const available = Math.max(48, Math.min(246, useAbove ? above : below));
    const width = Math.min(rect.width, window.innerWidth - 32);
    dropdown.style.width = `${width}px`;
    dropdown.style.left = `${Math.max(16, Math.min(rect.left, window.innerWidth - width - 16))}px`;
    dropdown.style.maxHeight = `${available}px`;
    dropdown.style.setProperty("--v2afba2a6", "auto");
    dropdown.style.top = useAbove
      ? "auto"
      : `${Math.max(16, rect.bottom + gap)}px`;
    dropdown.style.bottom = useAbove
      ? `${Math.max(16, window.innerHeight - rect.top + gap)}px`
      : "auto";
  };
  const setOpen = (kind: "duration" | "nationality" | null) => {
    if (kind) closeDatepicker();
    state.openKind = kind;
    state.highlightedIndex = 0;
    setDropdownVisibility(form, kind);
    if (kind === "nationality") {
      const filtered = filterVisitorNormalNationalities(
        nationalities,
        state.nationality ? "" : nationalityInput.value,
        locale
      );
      renderNationalityOptions(
        form,
        filtered,
        state.nationality?.countryCode ?? null
      );
    }
    if (kind) form.dataset.localDropdownPositioned = "true";
    else delete form.dataset.localDropdownPositioned;
    positionDropdown();
  };

  const chooseDuration = (code: string) => {
    const selected = durationByCode(durations, code);
    if (!selected) return;
    state.durationCode = selected.code;
    durationInput.value = selected.title;
    durationInput.dataset.value = selected.code;
    clearFieldError(form, durationInput);
    updateModel();
    setOpen(null);
  };

  const chooseNationality = (countryCode: string) => {
    const selected = nationalities.find(
      country => country.countryCode === countryCode
    );
    if (!selected) return;
    state.nationality = selected;
    clearFieldError(form, nationalityInput);
    updateModel();
    setOpen(null);
  };

  const onDateValue = (date: Date | null) => {
    if (applyDate(form, dateInput, date, locale, state, today)) updateModel();
    else if (state.startDate) {
      dateInput.value = formatVisitorNormalDate(state.startDate, locale);
      dateInput.dataset.iso = isoDate(state.startDate);
      dateInput.dataset.localDateIso = isoDate(state.startDate);
    } else {
      dateInput.value = "";
      delete dateInput.dataset.iso;
      delete dateInput.dataset.localDateIso;
    }
  };

  const onDateInput = () => onDateValue(sourceDateFromInput(dateInput));
  const onDateCustom = (event: Event) => {
    const date = sourceDateFromDetail(
      (event as CustomEvent<DateEventDetail>).detail
    );
    if (date) onDateValue(date);
  };
  const onDurationInput = () => {
    const code = durationInput.dataset.value;
    if (code) chooseDuration(code);
  };
  const onNationalityInput = () => {
    if (
      state.nationality &&
      nationalityInput.value !== state.nationality.name
    ) {
      state.nationality = null;
      updateModel();
    }
    const filtered = filterVisitorNormalNationalities(
      nationalities,
      nationalityInput.value,
      locale
    );
    renderNationalityOptions(form, filtered, null);
    clearFieldError(form, nationalityInput);
    fieldWrapper(nationalityInput)?.classList.toggle(
      "ds-base-input__wrapper--filled",
      Boolean(nationalityInput.value)
    );
    if (!state.openKind) setOpen("nationality");
    positionDropdown();
  };

  const onFormClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('[data-test="InputDateQC"]')) {
      setOpen(null);
      return;
    }
    const backdrop = target.closest<HTMLElement>(
      "[data-local-dropdown-backdrop]"
    );
    if (backdrop && target === backdrop) {
      stopLocal(event);
      setOpen(null);
      return;
    }
    const durationOption = target.closest<HTMLElement>(
      '[data-local-option="duration"]'
    );
    if (durationOption) {
      stopLocal(event);
      chooseDuration(durationOption.dataset.code ?? "");
      return;
    }
    const nationalityOption = target.closest<HTMLElement>(
      '[data-local-option="nationality"]'
    );
    if (nationalityOption) {
      stopLocal(event);
      chooseNationality(nationalityOption.dataset.code ?? "");
      return;
    }
    const chip = target.closest<HTMLElement>("[data-local-nationality-chip]");
    if (chip) {
      stopLocal(event);
      chooseNationality(chip.dataset.code ?? "");
      return;
    }
    if (
      target.closest(
        '[data-test="duration-input"], [data-local-field="duration"]'
      )
    ) {
      stopLocal(event);
      setOpen(state.openKind === "duration" ? null : "duration");
      return;
    }
    if (
      target.closest(
        '[data-test="nationality-select"], [data-local-field="nationality"]'
      )
    ) {
      stopLocal(event);
      setOpen(state.openKind === "nationality" ? null : "nationality");
      nationalityInput.focus({ preventScroll: true });
      return;
    }
    if (target.closest('[data-test="buy-policy-button"]')) {
      stopLocal(event);
      submitLocal();
      return;
    }
    if (target.closest('[data-test="b2b-link"]')) {
      stopLocal(event);
      context.onNotice(visitorNormalB2bNotice(locale));
    }
  };

  const onFormKeydown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const inputKind =
      target === durationInput
        ? "duration"
        : target === nationalityInput
          ? "nationality"
          : null;
    const optionKind = target.closest<HTMLElement>("[data-local-option]")
      ?.dataset.localOption as "duration" | "nationality" | undefined;
    const kind = inputKind ?? optionKind;
    if (event.key === "Escape" && state.openKind) {
      stopLocal(event);
      setOpen(null);
      (inputKind === "nationality" ? nationalityInput : durationInput).focus({
        preventScroll: true,
      });
      return;
    }
    if (!kind || !["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return;
    if (!state.openKind) {
      if (event.key === "ArrowDown" || event.key === "Enter") {
        stopLocal(event);
        setOpen(kind);
        focusOption(form, kind, 0);
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      stopLocal(event);
      const options = Array.from(
        form.querySelectorAll<HTMLElement>(`[data-local-option="${kind}"]`)
      ).filter(option => !option.hidden);
      if (!options.length) return;
      const delta = event.key === "ArrowDown" ? 1 : -1;
      state.highlightedIndex =
        (state.highlightedIndex + delta + options.length) % options.length;
      focusOption(form, kind, state.highlightedIndex);
      return;
    }
    if (event.key === "Enter") {
      stopLocal(event);
      const options = Array.from(
        form.querySelectorAll<HTMLElement>(`[data-local-option="${kind}"]`)
      ).filter(option => !option.hidden);
      const option = options[state.highlightedIndex] ?? options[0];
      if (option) {
        if (kind === "duration") chooseDuration(option.dataset.code ?? "");
        else chooseNationality(option.dataset.code ?? "");
      }
    }
  };

  const submitLocal = () => {
    const fillField = locale === "ar" ? "املأ الحقل" : "Fill in the field";
    let firstInvalid: HTMLInputElement | null = null;
    if (!state.startDate) {
      setFieldError(form, dateInput, fillField);
      firstInvalid ??= dateInput;
    } else clearFieldError(form, dateInput);
    if (!durationByCode(durations, state.durationCode)) {
      setFieldError(form, durationInput, fillField);
      firstInvalid ??= durationInput;
    } else clearFieldError(form, durationInput);
    if (!state.nationality) {
      setFieldError(form, nationalityInput, fillField);
      firstInvalid ??= nationalityInput;
    } else clearFieldError(form, nationalityInput);
    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: true });
      return;
    }
    if (context.navigate) {
      const duration = durationByCode(durations, state.durationCode);
      const nationality = state.nationality;
      const startDate = state.startDate;
      if (!duration || !nationality || !startDate) return;
      setVisitorFlowHandoff({
        locale,
        startDateISO: isoDate(startDate),
        durationCode: duration.code,
        durationDays: duration.duration,
        nationalityCountryCode: nationality.countryCode,
        nationalityName: nationality.name,
      });
      context.navigate(`/${locale}/visitors/holder-info`);
      return;
    }
    context.onNotice(visitorNormalLocalNotice(locale));
  };

  dateInput.disabled = false;
  dateInput.readOnly = true;
  dateInput.removeAttribute("aria-disabled");
  dateInput.setAttribute("data-private", "true");
  dateInput.setAttribute("data-hj-suppress", "");
  durationInput.disabled = false;
  durationInput.readOnly = true;
  durationInput.removeAttribute("aria-disabled");
  durationInput.setAttribute("data-private", "true");
  durationInput.setAttribute("data-hj-suppress", "");
  nationalityInput.disabled = false;
  nationalityInput.readOnly = false;
  nationalityInput.removeAttribute("aria-disabled");
  nationalityInput.setAttribute("data-private", "true");
  nationalityInput.setAttribute("data-hj-suppress", "");
  buyButton.type = "button";
  buyButton.setAttribute(
    "data-local-action",
    context.navigate ? "visitor-holder-info" : "preview-only"
  );
  applyDate(form, dateInput, today, locale, state, today);
  chooseDuration(state.durationCode);
  renderNationalityOptions(form, nationalities, null);
  updateModel();
  setOpen(null);

  dateInput.addEventListener("input", onDateInput, true);
  dateInput.addEventListener("change", onDateInput, true);
  ["date-change", "datepicker-change", "update:modelValue"].forEach(type =>
    dateInput.addEventListener(type, onDateCustom as EventListener, true)
  );
  durationInput.addEventListener("change", onDurationInput, true);
  nationalityInput.addEventListener("input", onNationalityInput, true);
  form.addEventListener("click", onFormClick, true);
  form.addEventListener("keydown", onFormKeydown, true);

  const onDocumentClick = (event: MouseEvent) => {
    if (!state.openKind) return;
    const target = event.target;
    const owner = form
      .querySelector<HTMLElement>(`[data-local-dropdown="${state.openKind}"]`)
      ?.closest(".ds-base-select");
    if (target instanceof Node && !owner?.contains(target)) setOpen(null);
  };
  const onDocumentKeydown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !state.openKind) return;
    if (!(event.target instanceof Node) || !form.contains(event.target)) return;
    stopLocal(event);
    const kind = state.openKind;
    setOpen(null);
    (kind === "nationality" ? nationalityInput : durationInput).focus({
      preventScroll: true,
    });
  };
  document.addEventListener("click", onDocumentClick, true);
  document.addEventListener("keydown", onDocumentKeydown, true);

  const onFormMove = () => {
    setOpen(null);
    closeDatepicker();
  };
  form.addEventListener("qic:visitor-form-move", onFormMove);
  window.addEventListener("resize", positionDropdown);
  window.addEventListener("scroll", positionDropdown, true);

  let datepickerCleanup = () => {};
  if (main) {
    datepickerCleanup = installLifeClassicDatepicker(main, dateInput, {
      locale,
      scopeSelector: 'main[data-product-id="visitors"]',
      bounds: { min: today, max: TECHNICAL_MAX_DATE },
      defaultDate: today,
      parse: value => parseVisitorNormalDate(value),
      format: value => formatVisitorNormalDate(value, locale),
      calendarLabel:
        locale === "ar" ? "اختيار تاريخ البداية" : "Start date picker",
    });
  }

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    datepickerCleanup();
    dateInput.removeEventListener("input", onDateInput, true);
    dateInput.removeEventListener("change", onDateInput, true);
    ["date-change", "datepicker-change", "update:modelValue"].forEach(type =>
      dateInput.removeEventListener(type, onDateCustom as EventListener, true)
    );
    durationInput.removeEventListener("change", onDurationInput, true);
    nationalityInput.removeEventListener("input", onNationalityInput, true);
    form.removeEventListener("click", onFormClick, true);
    form.removeEventListener("keydown", onFormKeydown, true);
    document.removeEventListener("click", onDocumentClick, true);
    document.removeEventListener("keydown", onDocumentKeydown, true);
    form.removeEventListener("qic:visitor-form-move", onFormMove);
    window.removeEventListener("resize", positionDropdown);
    window.removeEventListener("scroll", positionDropdown, true);
    setOpen(null);
    form
      .querySelectorAll<HTMLElement>("[data-local-visitor-normal-error-for]")
      .forEach(error => error.remove());
    form
      .querySelectorAll<HTMLElement>(".ds-base-input__wrapper--error")
      .forEach(wrapper =>
        wrapper.classList.remove("ds-base-input__wrapper--error")
      );
    form
      .querySelectorAll<HTMLElement>(".ds-base-input__label--error")
      .forEach(label => label.classList.remove("ds-base-input__label--error"));
    form
      .querySelectorAll<HTMLElement>("[data-local-select-preview]")
      .forEach(owner => owner.removeAttribute("data-local-dropdown-open"));
    form
      .querySelectorAll<HTMLInputElement>("input[data-local-select-preview]")
      .forEach(input => input.setAttribute("aria-expanded", "false"));
    form
      .querySelectorAll<HTMLElement>("[data-local-option]")
      .forEach(option => {
        option.hidden = false;
        option.tabIndex = 0;
        option.setAttribute("aria-selected", "false");
        option.removeAttribute("aria-activedescendant");
        option.classList.remove("ds-dropdown-option--selected");
      });
    dateInput.value = "";
    durationInput.value = "";
    nationalityInput.value = "";
    dateInput.removeAttribute("aria-invalid");
    durationInput.removeAttribute("aria-invalid");
    nationalityInput.removeAttribute("aria-invalid");
    dateInput.removeAttribute("data-iso");
    dateInput.removeAttribute("data-local-date-iso");
    durationInput.removeAttribute("data-value");
    nationalityInput.removeAttribute("data-value");
    nationalityInput.removeAttribute("data-country-code");
    form
      .querySelectorAll<HTMLElement>("[data-local-nationality-chip]")
      .forEach(chip => {
        chip.hidden = false;
      });
    form
      .querySelectorAll<HTMLElement>(
        "[data-local-period-start], [data-local-period-end]"
      )
      .forEach(node => {
        node.textContent = "";
      });
    for (const name of [
      "localDurationCode",
      "localStartDate",
      "localNationalityCountryCode",
      "localNationalityName",
      "localDropdown",
      "localDropdownOpen",
      "localDropdownPositioned",
    ])
      delete form.dataset[name];
    for (const [field, attributes] of initialAttributes) {
      for (const [name, value] of attributes) {
        if (value === null) field.removeAttribute(name);
        else field.setAttribute(name, value);
      }
    }
    buyButton.setAttribute("type", initialBuyType ?? "button");
    if (initialBuyAction === null)
      buyButton.removeAttribute("data-local-action");
    else buyButton.setAttribute("data-local-action", initialBuyAction);
    installedForms.delete(form);
  };
  installedForms.set(form, cleanup);
  return cleanup;
}

export const __visitorNormalControlsTest = {
  isoDate,
  isValidVisitorDate,
  sourceDateFromDetail,
  sourceDateFromInput,
};
