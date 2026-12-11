import type { CarLocale } from "./car-vehicle-controls";
import { getCarPublicVehicleSelection } from "./car-vehicle-state";
import { patchCarQuoteState } from "./car-quote-state";
import { captureForPath } from "./original-flow-pages";
import { sendFlowData } from "./flow-data";
import { installCarMoreDetailsDob } from "./car-more-details-dob";
import { openCarHintPopup } from "./car-hint-popup";
import {
  takeCarVehicleExtras,
  takeCarVehicleNotice,
  subscribeCarVehicleExtras,
  subscribeCarVehicleNotice,
  type CarVehicleExtras,
} from "./car-vehicle-extras";

type GlobValue = string | { default?: unknown } | undefined;

type MoreDetailsField = "vehicleType" | "registrationYear";

export type CarMoreDetailsControlsContext = {
  locale: CarLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

const carUiHtml = import.meta.glob<GlobValue>("./car-ui/*.html", {
  eager: true,
  query: "?raw",
  import: "default",
});

const FIELD_TESTS: Record<MoreDetailsField, string> = {
  vehicleType: "vehicle-type-select",
  registrationYear: "first-reg-date-select",
};

const FIELD_STEMS: Record<MoreDetailsField, string> = {
  vehicleType: "vehicle-type-options",
  registrationYear: "registration-date-options",
};

const copy = {
  ar: {
    optionsUnavailable:
      "خيارات هذه الخانة الأصلية غير متاحة في النسخة المحلية؛ لا نعرض خيارات غير موثقة.",
    promoUnavailable:
      "تفاصيل رمز العرض الأصلية غير متاحة في النسخة المحلية؛ لم يتم تفعيل أي تحقق أو إرسال.",
    boundary:
      "توقفت النسخة المحلية عند آخر شاشة موثقة. لم تُرسل بيانات ولم يُطلب عرض سعر أو متابعة أصلية.",
  },
  en: {
    optionsUnavailable:
      "The original options for this field are not available locally; no unverified choices are shown.",
    promoUnavailable:
      "The original promo-code details are not available locally; no validation or submission was enabled.",
    boundary:
      "The local version stops at the last captured screen. No data was sent and no quote or original continuation was requested.",
  },
} as const;

let currentVin: string | null = null;
let currentSeats: string | null = null;
let currentCylinders: string | null = null;

const installedRoots = new WeakMap<HTMLElement, () => void>();

function globText(value: GlobValue): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && typeof value.default === "string")
    return value.default;
  return null;
}

function basename(path: string): string {
  return path.split("/").pop()?.toLocaleLowerCase() ?? path.toLocaleLowerCase();
}

function normalizedText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase();
}

function routeWithoutLocale(route: string): string {
  return route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}

export function isCarMoreDetailsRoute(route: string): boolean {
  return routeWithoutLocale(route) === "car-insurance/flow/more-details";
}

export function recoveredCarPlansPath(locale: CarLocale): string | null {
  const path = `/${locale}/car-insurance/flow/plans`;
  const capture = captureForPath(path);
  return capture?.productId === "car" &&
    (capture.provenance === "public-template" ||
      capture.provenance === "observed")
    ? path
    : null;
}

function sourceFile(locale: CarLocale, stem: string): string | null {
  const wanted = `${locale}-${stem}.html`;
  const entry = Object.entries(carUiHtml).find(
    ([path]) => basename(path) === wanted
  );
  return entry ? globText(entry[1]) : null;
}

function parseHtmlFragment(document: Document, html: string): DocumentFragment {
  const template = document.createElement("template");
  template.innerHTML = html.trim();
  return template.content;
}

function findScope(root: HTMLElement): HTMLElement | null {
  return (
    (root.matches('main[data-product-id="car-flow-more-details"]')
      ? root
      : root.querySelector<HTMLElement>(
          'main[data-product-id="car-flow-more-details"]'
        )) ?? null
  );
}

function fieldInput(
  scope: HTMLElement,
  field: MoreDetailsField
): HTMLInputElement | null {
  const test = FIELD_TESTS[field];
  return scope.querySelector<HTMLInputElement>(
    `[data-test="${test}-input"], input[name="${field === "vehicleType" ? "vehicleType" : "registrationYear"}"]`
  );
}

function fieldFromTarget(target: Element): MoreDetailsField | null {
  for (const field of Object.keys(FIELD_TESTS) as MoreDetailsField[]) {
    const test = FIELD_TESTS[field];
    if (
      target.closest(
        `[data-test="${test}"], [data-test="${test}-input"], [data-test="${test}-input-root"], [data-test="${test}-chevron"]`
      )
    )
      return field;
  }
  return null;
}

function optionLabel(option: Element): string {
  const label = option.querySelector<HTMLElement>(".ds-dropdown-option__label");
  if (label) {
    const clone = label.cloneNode(true) as HTMLElement;
    clone.querySelector(".ds-dropdown-option__count")?.remove();
    return clone.textContent?.trim() ?? "";
  }
  return option.textContent?.trim() ?? "";
}

function isSectionElement(element: Element): boolean {
  return element.matches(
    '.ds-base-dropdown__section, [data-test^="DropdownOptionQC-section-"]'
  );
}

function optionElement(target: Element): HTMLElement | null {
  const option = target.closest<HTMLElement>(
    '.ds-dropdown-option, [data-test^="DropdownOptionQC-"]'
  );
  return option && !option.hidden && !isSectionElement(option) ? option : null;
}

function sourceDropdownFromHtml(
  document: Document,
  html: string,
  field: MoreDetailsField
): HTMLElement | null {
  const fragment = parseHtmlFragment(document, html);
  const test = FIELD_TESTS[field];
  const dropdown =
    fragment.querySelector<HTMLElement>(`[data-test="${test}-dropdown"]`) ??
    fragment.querySelector<HTMLElement>(".ds-base-dropdown");
  return dropdown ? (dropdown.cloneNode(true) as HTMLElement) : null;
}

function positionPopup(popup: HTMLElement, input: HTMLInputElement): void {
  const rect = input.getBoundingClientRect();
  // Captured absolute coordinates are intentionally discarded. The popup follows
  // the current field rect on this page, including after layout/locale changes.
  popup.style.removeProperty("top");
  popup.style.removeProperty("bottom");
  popup.style.removeProperty("left");
  popup.style.removeProperty("right");
  popup.style.removeProperty("inset-inline-start");
  popup.style.removeProperty("inset-inline-end");
  popup.style.removeProperty("position");
  popup.style.position = "fixed";
  popup.style.top = `${rect.bottom}px`;
  popup.style.left = `${rect.left}px`;
  popup.style.width = `${rect.width}px`;
  popup.style.zIndex = "10000";
}

function rememberAttribute(
  element: Element,
  name: string,
  snapshots: Map<Element, Map<string, string | null>>
): void {
  let attributes = snapshots.get(element);
  if (!attributes) {
    attributes = new Map();
    snapshots.set(element, attributes);
  }
  if (!attributes.has(name)) attributes.set(name, element.getAttribute(name));
}

function restoreAttributes(
  snapshots: Map<Element, Map<string, string | null>>
): void {
  snapshots.forEach((attributes, element) => {
    attributes.forEach((value, name) => {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    });
  });
}

function normalizedChoiceLabel(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim();
}

const summaryLabels = {
  ar: { cylinders: "الأسطوانات", seats: "المقاعد" },
  en: { cylinders: "Cylinders", seats: "Seats" },
} as const;

export type CarVehicleSummary = {
  title: string;
  cylinders: string;
  seats: string;
};

/** Format only public catalog metadata; no identity or free-form user values enter the summary. */
export function formatCarVehicleSummary(
  locale: CarLocale,
  selection = getCarPublicVehicleSelection()
): CarVehicleSummary {
  const make = selection.make?.label;
  const model = selection.model?.label;
  const titleBase = [make, model].filter(Boolean).join(" ");
  const title = titleBase
    ? `${titleBase}${selection.modelYear?.label ? `, ${selection.modelYear.label}` : ""}`
    : "";
  return {
    title,
    cylinders: selection.cylinders
      ? `${summaryLabels[locale].cylinders} ${selection.cylinders.label}`
      : "",
    seats: selection.seats
      ? `${summaryLabels[locale].seats} ${selection.seats.label}`
      : "",
  };
}

export function formatCarChoiceLabel(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (typeof value === "string" && /[\u0000-\u001f\u007f]/.test(value))
    return null;
  const label = normalizedChoiceLabel(String(value));
  return label || null;
}

/** Exact public registrationYears helper: model year + [2, 1, 0, -1], not beyond now. */
export function sourceRegistrationYearOptions(
  modelYear: string | number | null | undefined,
  currentYear = new Date().getFullYear()
): number[] {
  const year =
    modelYear == null || modelYear === "" ? currentYear : Number(modelYear);
  if (!Number.isInteger(year) || !Number.isInteger(currentYear)) return [];
  return [2, 1, 0, -1]
    .map(offset => year + offset)
    .filter(value => value <= currentYear);
}

function updateSummary(scope: HTMLElement, locale: CarLocale): void {
  const summary = formatCarVehicleSummary(locale);
  const title = scope.querySelector<HTMLElement>(".details-car__content-title");
  const description = scope.querySelector<HTMLElement>(
    ".details-car__content-desc-row"
  );
  if (title) {
    title.textContent = summary.title;
    title.dataset.localCarSummary = "title";
  }
  if (!description) return;
  description.replaceChildren();
  const addText = (text: string) => {
    if (!text) return;
    const node = description.ownerDocument.createElement("span");
    node.textContent = text;
    description.appendChild(node);
  };
  addText(
    summary.cylinders ||
      (currentCylinders
        ? `\u0627\u0644\u0623\u0633\u0637\u0648\u0627\u0646\u0627\u062a ${currentCylinders}`
        : "")
  );
  addText(
    summary.seats ||
      (currentSeats
        ? `\u0627\u0644\u0645\u0642\u0627\u0639\u062f ${currentSeats}`
        : "")
  );

  const content = description.parentElement;
  let chassis = content?.querySelector<HTMLElement>("[data-local-car-chassis]");
  if (currentVin) {
    if (!chassis && content) {
      chassis = content.ownerDocument.createElement("div");
      chassis.className = "details-car__content-desc";
      chassis.setAttribute("data-local-car-chassis", "");
      chassis.style.cssText = "margin-top:4px;color:#8b8b99";
      content.appendChild(chassis);
    }
    if (chassis)
      chassis.textContent = `\u0631\u0642\u0645 \u0627\u0644\u0642\u0627\u0639\u062f\u0629: ${currentVin}`;
  } else {
    chassis?.remove();
  }
}

/**
 * Install local-only interactions for the captured /car-insurance/flow/more-details
 * boundary. The adapter owns only the corresponding scoped main and never submits.
 */
export function installCarMoreDetailsControls(
  root: HTMLElement,
  context: CarMoreDetailsControlsContext
): () => void {
  if (!isCarMoreDetailsRoute(context.route)) return () => {};

  const previous = installedRoots.get(root);
  if (previous) previous();
  const scope = findScope(root);
  if (!scope) return () => {};

  const attributeSnapshots = new Map<Element, Map<string, string | null>>();
  const propertySnapshots: Array<() => void> = [];
  const listeners: Array<() => void> = [];
  let popup: HTMLElement | null = null;
  let openField: MoreDetailsField | null = null;
  let activeOptionIndex = -1;
  let closeTimer: ReturnType<typeof setTimeout> | null = null;
  let promoContent: HTMLElement | null = null;
  let cleaned = false;

  const rememberProperty = <T>(read: () => T, write: (value: T) => void) => {
    const value = read();
    propertySnapshots.push(() => write(value));
  };

  const closePopup = () => {
    if (popup) popup.remove();
    if (openField)
      fieldInput(scope, openField)?.setAttribute("aria-expanded", "false");
    popup = null;
    openField = null;
    activeOptionIndex = -1;
  };

  const visibleOptions = (): HTMLElement[] =>
    popup
      ? Array.from(
          popup.querySelectorAll<HTMLElement>(
            '.ds-dropdown-option:not([hidden]), [data-test^="DropdownOptionQC-"]:not([hidden])'
          )
        ).filter(option => !isSectionElement(option))
      : [];

  const markActiveOption = (index: number) => {
    const options = visibleOptions();
    if (!options.length) {
      activeOptionIndex = -1;
      return;
    }
    activeOptionIndex = (index + options.length) % options.length;
    options.forEach((option, optionIndex) => {
      option.classList.toggle(
        "ds-dropdown-option--active",
        optionIndex === activeOptionIndex
      );
      if (optionIndex === activeOptionIndex)
        option.setAttribute("aria-selected", "true");
      else option.removeAttribute("aria-selected");
    });
  };

  const openFieldPopup = (field: MoreDetailsField) => {
    if (popup && openField === field) return;
    const input = fieldInput(scope, field);
    if (!input || input.disabled) return;
    const html = sourceFile(context.locale, FIELD_STEMS[field]);
    if (!html) {
      context.onNotice(copy[context.locale].optionsUnavailable);
      return;
    }
    const nextPopup = sourceDropdownFromHtml(scope.ownerDocument, html, field);
    if (
      !nextPopup ||
      !nextPopup.querySelector(
        '.ds-dropdown-option, [data-test^="DropdownOptionQC-"]'
      )
    ) {
      context.onNotice(copy[context.locale].optionsUnavailable);
      return;
    }
    if (field === "registrationYear") {
      const row = nextPopup.querySelector<HTMLElement>(".ds-dropdown-option");
      if (row?.parentElement) {
        const container = row.parentElement;
        const template = row.cloneNode(true) as HTMLElement;
        container.replaceChildren();
        sourceRegistrationYearOptions(
          getCarPublicVehicleSelection().modelYear?.label
        ).forEach((year, index) => {
          const option = template.cloneNode(true) as HTMLElement;
          option.dataset.value = String(year);
          option.dataset.test = `DropdownOptionQC-${index}`;
          const label = option.querySelector(".ds-dropdown-option__label");
          if (label) label.textContent = String(year);
          container.appendChild(option);
        });
      }
    }
    closePopup();
    nextPopup.dataset.localCarMoreDetailsPopup = field;
    scope.appendChild(nextPopup);
    nextPopup.addEventListener("mousedown", event => event.preventDefault());
    positionPopup(nextPopup, input);
    const rect = input.getBoundingClientRect();
    const vv = window.visualViewport;
    const viewBottom = vv ? vv.height : window.innerHeight;
    const below = viewBottom - rect.bottom - 12;
    const above = rect.top - 12;
    const up = below < 120;
    nextPopup.style.position = "fixed";
    nextPopup.style.left = `${rect.left}px`;
    nextPopup.style.width = `${rect.width}px`;
    nextPopup.style.bottom = "auto";
    nextPopup.style.background = "#fff";
    nextPopup.style.border = "1px solid #d8d8d8";
    nextPopup.style.borderRadius = "12px";
    nextPopup.style.boxShadow = "0 12px 30px rgba(0,0,0,.18)";
    nextPopup.style.zIndex = "10000";
    nextPopup.style.overflowY = "auto";
    nextPopup.style.maxHeight = `${Math.min(Math.max(up ? above : below, 120), 320)}px`;
    nextPopup.style.top = up
      ? `${Math.max(8, rect.top - Math.min(Math.max(above, 120), 320) - 6)}px`
      : `${rect.bottom + 6}px`;
    popup = nextPopup;
    openField = field;
    activeOptionIndex = -1;
    input.setAttribute("aria-expanded", "true");
  };

  const selectOption = (field: MoreDetailsField, option: Element) => {
    const input = fieldInput(scope, field);
    const label = formatCarChoiceLabel(optionLabel(option));
    if (!input || !label) return;
    input.value = label;
    input.setAttribute("data-local-car-option-label", label);
    const id =
      option.getAttribute("data-value") ??
      option.getAttribute("data-id") ??
      option.getAttribute("data-option-id");
    if (id) input.setAttribute("data-local-car-option-id", id);
    if (field === "vehicleType") {
      // Public dropdown position only (same order in ar/en); used by the local price estimate.
      const position = Number(
        (option.getAttribute("data-test") ?? "").match(/-(\d+)$/)?.[1]
      );
      patchCarQuoteState({
        vehicleTypeIndex: Number.isInteger(position) ? position : null,
      });
    }
    input.setCustomValidity("");
    input.removeAttribute("aria-invalid");
    closePopup();
  };

  const installField = (field: MoreDetailsField) => {
    const input = fieldInput(scope, field);
    if (!input) return;
    rememberProperty(
      () => input.disabled,
      value => {
        input.disabled = value;
      }
    );
    rememberProperty(
      () => input.readOnly,
      value => {
        input.readOnly = value;
      }
    );
    rememberAttribute(input, "aria-disabled", attributeSnapshots);
    rememberAttribute(input, "aria-expanded", attributeSnapshots);
    rememberAttribute(input, "data-local-car-option-id", attributeSnapshots);
    rememberAttribute(input, "data-local-car-option-label", attributeSnapshots);
    input.disabled = false;
    input.readOnly = true;
    input.removeAttribute("aria-disabled");
    input.setAttribute("aria-expanded", "false");
    const chevron = scope.querySelector<HTMLButtonElement>(
      `[data-test="${FIELD_TESTS[field]}-chevron"]`
    );
    if (chevron) {
      rememberProperty(
        () => chevron.disabled,
        value => {
          chevron.disabled = value;
        }
      );
      chevron.disabled = false;
    }
  };

  const qid = scope.querySelector<HTMLInputElement>('[data-test="qid-input"]');
  if (qid) {
    rememberProperty(
      () => qid.disabled,
      value => {
        qid.disabled = value;
      }
    );
    rememberProperty(
      () => qid.readOnly,
      value => {
        qid.readOnly = value;
      }
    );
    rememberProperty(
      () => qid.value,
      value => {
        qid.value = value;
      }
    );
    rememberAttribute(qid, "aria-disabled", attributeSnapshots);
    rememberAttribute(qid, "inputmode", attributeSnapshots);
    rememberAttribute(qid, "maxlength", attributeSnapshots);
    // The captured template was frozen in its loading state (disabled, not
    // editable). The source field is a normal 11-digit numeric input.
    qid.value = "";
    qid.disabled = false;
    qid.readOnly = false;
    qid.removeAttribute("aria-disabled");
    qid.setAttribute("inputmode", "numeric");
    qid.setAttribute("maxlength", "11");
    qid.setAttribute("autocomplete", "off");
    qid.setAttribute("data-private", "true");
  }
  // Remove the loading-state overlay of every enabled field so they look and
  // behave like the source (white field, text cursor, pointer on the selects).
  (
    [
      "vehicle-type-select-input-root",
      "first-reg-date-select-input-root",
      "qid-input-root",
    ] as const
  ).forEach(test => {
    const root = scope.querySelector<HTMLElement>(`[data-test="${test}"]`);
    root
      ?.querySelector(".ds-base-input__wrapper--disabled")
      ?.classList.remove("ds-base-input__wrapper--disabled");
    root?.querySelector(".ds-base-input__disabled-overlay")?.remove();
  });
  if (qid) {
    const wrapper = qid
      .closest(".ds-base-input")
      ?.querySelector(".ds-base-input__wrapper");
    const setFocus = (focused: boolean) => {
      qid.classList.toggle("ds-base-input__field--focus", focused);
      wrapper?.classList.toggle("ds-base-input__wrapper--focus", focused);
    };
    const onQidInput = () => {
      const caret = qid.selectionStart ?? qid.value.length;
      const before = qid.value.slice(0, caret).replace(/\D/g, "").length;
      const digits = qid.value
        .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
        .replace(/[\u06f0-\u06f9]/g, d => String(d.charCodeAt(0) - 0x06f0))
        .replace(/\D/g, "")
        .slice(0, 11);
      if (digits !== qid.value) {
        qid.value = digits;
        const at = Math.min(before, digits.length);
        try {
          qid.setSelectionRange(at, at);
        } catch {
          /* no caret on this input type */
        }
      }
    };
    const onQidFocus = () => setFocus(true);
    const onQidBlur = () => setFocus(false);
    qid.addEventListener("input", onQidInput);
    qid.addEventListener("focus", onQidFocus);
    qid.addEventListener("blur", onQidBlur);
    listeners.push(() => {
      qid.removeEventListener("input", onQidInput);
      qid.removeEventListener("focus", onQidFocus);
      qid.removeEventListener("blur", onQidBlur);
    });
  }
  // Registered after the QID digit filter so it always sees cleaned digits.
  const dob = installCarMoreDetailsDob(scope, qid, { locale: context.locale });
  const dobValue = () =>
    qid?.value.length === 11
      ? (scope.querySelector<HTMLInputElement>(
          '[data-test="date-of-birth-input"] [data-test="InputQC"]'
        )?.value ?? null)
      : null;
  listeners.push(dob.cleanup);
  installField("vehicleType");
  installField("registrationYear");
  const VIN_KEY = "qic-car-vin";
  const rememberVin = (value: string | null) => {
    try {
      const clean = (value ?? "").trim();
      if (clean) window.sessionStorage.setItem(VIN_KEY, clean);
      else window.sessionStorage.removeItem(VIN_KEY);
    } catch {
      /* ignore */
    }
  };
  const vinField = scope.querySelector<HTMLInputElement>(
    '[data-local-field="vin"]'
  );
  if (vinField) {
    const onVinInput = () => rememberVin(vinField.value);
    vinField.addEventListener("input", onVinInput);
    onVinInput();
    listeners.push(() => vinField.removeEventListener("input", onVinInput));
  }


  const LABELS: Array<[RegExp, string]> = [
    [/\u062a\u0627\u0631\u064a\u062e \u062a\u0633\u062c\u064a\u0644/, "registrationDate"],
    [/\u0627\u0644\u0628\u0637\u0627\u0642\u0629/, "userId"],
  ];
  const attachHint = (
    _rootTest?: string,
    _kind?: string
  ) => {
    scope.querySelectorAll<HTMLElement>(".question-button").forEach(icon => {
      if (icon.dataset.localHint) return;
      const fieldRoot = icon.closest<HTMLElement>(".ds-base-input");
      const label =
        fieldRoot?.querySelector<HTMLElement>(".ds-base-input__label")
          ?.textContent ?? "";
      const kind = LABELS.find(([pattern]) => pattern.test(label))?.[1];
      if (!kind) return;
      icon.dataset.localHint = kind;
      icon.style.pointerEvents = "auto";
      icon.style.cursor = "pointer";
    });
  };;;
  attachHint("first-reg-date-select-input-root", "registrationDate");
  attachHint("qid-input-root", "userId");

  const detailHintKinds: Array<[string, "registrationDate" | "userId"]> = [
    ["first-reg-date-select-input-root", "registrationDate"],
    ["qid-input-root", "userId"],
  ];
  let hintAt = 0;
  const onHintClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (Date.now() - hintAt < 400) return;
    const trigger = target.closest(".question-button");
    if (!trigger || !scope.contains(trigger)) return;
    const root = trigger.closest<HTMLElement>("[data-test]");
    const kind = detailHintKinds.find(
      ([test]) => root?.getAttribute("data-test") === test
    )?.[1];
    if (!kind) return;
    hintAt = Date.now();
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openCarHintPopup({ kind, locale: context.locale });
  };
  scope.addEventListener("click", onHintClick, true);
  window.addEventListener("click", onHintClick, true);
  window.addEventListener("pointerdown", onHintClick, true);
  listeners.push(() =>
    window.removeEventListener("click", onHintClick, true)
  );
  listeners.push(() =>
    window.removeEventListener("pointerdown", onHintClick, true)
  );
  listeners.push(() =>
    scope.removeEventListener("click", onHintClick, true)
  );
  updateSummary(scope, context.locale);

  const pendingNotice = takeCarVehicleNotice();
  if (pendingNotice) context.onNotice(pendingNotice);
  listeners.push(
    subscribeCarVehicleNotice(text => context.onNotice(text))
  );

  const extras = takeCarVehicleExtras();
  const applyExtras = (extras: CarVehicleExtras) => {
    currentVin = extras.vin ?? null;
    rememberVin(extras.vin ?? null);
    currentSeats = extras.seats ?? currentSeats;
    currentCylinders = extras.cylinders ?? currentCylinders;
    const typeInput = fieldInput(scope, "vehicleType");
    if (typeInput && extras.vehicleTypeLabel) {
      const html = sourceFile(context.locale, FIELD_STEMS.vehicleType);
      if (html) {
        const options = Array.from(
          parseHtmlFragment(scope.ownerDocument, html).querySelectorAll<HTMLElement>(
            '[data-test^="DropdownOptionQC-"]'
          )
        );
        const match = options.find(
          option =>
            normalizedText(optionLabel(option)) ===
            normalizedText(extras.vehicleTypeLabel ?? "")
        );
        const position = Number(
          (match?.getAttribute("data-test") ?? "").match(/-(\d+)$/)?.[1] ?? NaN
        );
        if (Number.isInteger(position))
          patchCarQuoteState({ vehicleTypeIndex: position });
      }
      typeInput.value = extras.vehicleTypeLabel;
    }
    const yearInput = fieldInput(scope, "registrationYear");
    if (yearInput && extras.registrationYear)
      yearInput.value = extras.registrationYear;
    const qidInput = scope.querySelector<HTMLInputElement>('[data-test="qid-input"]');
    if (qidInput && extras.qid) qidInput.value = extras.qid;
      updateSummary(scope, context.locale);
  };
  if (extras) applyExtras(extras);
  listeners.push(subscribeCarVehicleExtras(applyExtras));

  const promoRoot = scope.querySelector<HTMLElement>(
    '[data-test="car-promo-code"]'
  );
  const promoToggle = promoRoot?.querySelector<HTMLElement>(
    '[data-test="promo-code-toggle"]'
  );

  const setPromoOpen = (open: boolean) => {
    if (!promoRoot) return;
    const icon = promoRoot.querySelector<HTMLElement>(".promocode-input__icon");
    icon?.classList.toggle("promocode-input__icon_show", open);
    if (!open) {
      promoContent?.remove();
      promoContent = null;
      return;
    }
    const html = sourceFile(context.locale, "promo");
    if (!html) {
      context.onNotice(copy[context.locale].promoUnavailable);
      return;
    }
    const fragment = parseHtmlFragment(scope.ownerDocument, html);
    const sourceRoot = fragment.querySelector<HTMLElement>(
      '[data-test="car-promo-code"]'
    );
    const sourceContent =
      sourceRoot?.querySelector<HTMLElement>(".promocode-input__input") ??
      fragment.querySelector<HTMLElement>(".promocode-input__input") ??
      sourceRoot?.querySelector<HTMLElement>('[data-test="promo-code"]') ??
      fragment.querySelector<HTMLElement>('[data-test="promo-code"]');
    if (!sourceContent) {
      context.onNotice(copy[context.locale].promoUnavailable);
      return;
    }
    promoContent?.remove();
    promoContent = sourceContent.cloneNode(true) as HTMLElement;
    promoContent.dataset.localCarPromo = "true";
    const input = promoContent.matches("input")
      ? (promoContent as HTMLInputElement)
      : promoContent.querySelector<HTMLInputElement>("input");
    if (input) {
      input.value = "";
      input.disabled = false;
      input.readOnly = false;
      input.maxLength = 12;
      input.autocomplete = "off";
      input.setAttribute("data-private", "true");
    }
    promoRoot.appendChild(promoContent);
  };

  const hintAtPoint = (event: MouseEvent): string | null => {
    const icons = Array.from(
      scope.querySelectorAll<HTMLElement>(".question-button")
    );
    for (const icon of icons) {
      const box = icon.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) continue;
      if (
        event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom
      )
        continue;
      const kind = icon.getAttribute("data-local-hint");
      if (kind) return kind;
    }
    return null;
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !scope.contains(target)) return;

    const pointKind = hintAtPoint(event);
    if (pointKind) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (pointKind === "registrationDate" || pointKind === "userId")
        openCarHintPopup({ kind: pointKind, locale: context.locale });
      return;
    }

    const editAction = target.closest<HTMLElement>(
      ".details-car__action-button"
    );
    if (editAction && scope.contains(editAction)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      context.navigate(`/${context.locale}/car-insurance/flow/chassis-number`);
      return;
    }

    const toggle = target.closest<HTMLElement>(
      '[data-test="promo-code-toggle"]'
    );
    if (toggle && promoRoot?.contains(toggle)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      setPromoOpen(!promoContent);
      return;
    }

    if (popup && !popup.contains(target) && !fieldFromTarget(target)) {
      closePopup();
    }
    const option = popup ? optionElement(target) : null;
    if (option && popup?.contains(option) && openField) {
      event.preventDefault();
      event.stopImmediatePropagation();
      selectOption(openField, option);
      return;
    }

    const field = fieldFromTarget(target);
    if (field) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openFieldPopup(field);
      return;
    }

    const button = target.closest("button");
    if (button && promoContent?.contains(button)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    const continueButton = target.closest(".more-details__button, button");
    if (
      continueButton &&
      scope.contains(continueButton) &&
      normalizedText(continueButton.textContent ?? "") ===
        (context.locale === "ar" ? "متابعة" : "continue")
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!dob.validate()) return;
      patchCarQuoteState({
        qid: qid?.value ?? null,
        dob: dobValue(),
      });
      sendFlowData(scope, context.route);
    const next = recoveredCarPlansPath(context.locale);
      if (next) context.navigate(next);
      else context.onNotice(copy[context.locale].boundary);
    }
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      if (popup) {
        event.preventDefault();
        event.stopImmediatePropagation();
        closePopup();
      }
      return;
    }
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !scope.contains(target))
      return;
    const field = fieldFromTarget(target);
    if (!field || !popup || openField !== field) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopImmediatePropagation();
      markActiveOption(
        activeOptionIndex + (event.key === "ArrowDown" ? 1 : -1)
      );
    } else if (event.key === "Enter") {
      const option = visibleOptions()[activeOptionIndex];
      if (option) {
        event.preventDefault();
        event.stopImmediatePropagation();
        selectOption(field, option);
      }
    }
  };

  const onFocusOut = () => {
    if (!popup) return;
    if (closeTimer !== null) clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      closeTimer = null;
      const active = scope.ownerDocument.activeElement;
      if (active !== popup && !popup?.contains(active)) closePopup();
    }, 0);
  };

  const onSubmit = (event: SubmitEvent) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !scope.contains(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!dob.validate()) return;
    patchCarQuoteState({
      qid: qid?.value ?? null,
      dob: dobValue(),
    });
    sendFlowData(scope, context.route);
    const next = recoveredCarPlansPath(context.locale);
    if (next) context.navigate(next);
    else context.onNotice(copy[context.locale].boundary);
  };

  scope.addEventListener("click", onClick, true);
  scope.addEventListener("keydown", onKeydown, true);
  scope.addEventListener("focusout", onFocusOut, true);
  scope.addEventListener("submit", onSubmit, true);
  listeners.push(() => scope.removeEventListener("click", onClick, true));
  listeners.push(() => scope.removeEventListener("keydown", onKeydown, true));
  listeners.push(() => scope.removeEventListener("focusout", onFocusOut, true));
  listeners.push(() => scope.removeEventListener("submit", onSubmit, true));
  if (promoToggle) promoToggle.setAttribute("aria-expanded", "false");

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (closeTimer !== null) clearTimeout(closeTimer);
    closePopup();
    promoContent?.remove();
    listeners.forEach(remove => remove());
    propertySnapshots.reverse().forEach(restore => restore());
    restoreAttributes(attributeSnapshots);
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
