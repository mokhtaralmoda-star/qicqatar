import rateTableMarkup from "./source-ui/school-rate-table-en.html?raw";

export type SchoolLevel = "kindergarten" | "school" | "university";
export type SchoolPlan = "A" | "B" | "C";

export const SCHOOL_LEVELS: readonly SchoolLevel[] = [
  "kindergarten",
  "school",
  "university",
];

/** Public A/B/C percentages; the active column follows the annual fee. */
export const SCHOOL_RATE_TABLE: Readonly<
  Record<SchoolLevel, Readonly<Record<SchoolPlan, number>>>
> = Object.freeze({
  kindergarten: Object.freeze({ A: 0.29, B: 0.52, C: 0.78 }),
  school: Object.freeze({ A: 1.0, B: 1.0, C: 1.11 }),
  university: Object.freeze({ A: 0.36, B: 0.64, C: 0.96 }),
});

export const SOURCE_CONFIRMED_FEE = 45_000;
const SOURCE_RATE_FACTORS = {
  kindergarten: { A: 0.0029, B: 0.0052, C: 0.0078 },
  school: { A: 0.01, B: 0.01, C: 0.0111 },
  university: { A: 0.0036, B: 0.0064, C: 0.0096 },
} as const;
const SOURCE_PERSONAL_DETAILS_ORIGIN = "https://qic.online";
const LOCAL_PERSONAL_DETAILS_PATH = "/en/school-fees/personal-details";

const SCHOOLING_CODES: Readonly<Record<SchoolLevel, string>> = Object.freeze({
  kindergarten: "01",
  school: "02",
  university: "03",
});

export interface SchoolQuoteCalculation {
  level: SchoolLevel;
  annualFee: number;
  plan: SchoolPlan | null;
  rate: number | null;
  price: number | null;
  supported: boolean;
}

/** Published inline calculator at school.qic.online/en/about; corroborated
 * against all12 public UI preset cases. No live insurance request is made. */
export function calculateSchoolQuote(
  level: SchoolLevel,
  annualFee: number
): SchoolQuoteCalculation {
  const supported =
    Number.isFinite(annualFee) && annualFee >= 1 && annualFee <= 75_000;
  const plan: SchoolPlan | null = !supported
    ? null
    : annualFee <= 30_000
      ? "A"
      : annualFee <= 50_000
        ? "B"
        : "C";
  const rate = plan === null ? null : SCHOOL_RATE_TABLE[level][plan];
  const price =
    plan === null
      ? null
      : Math.round(annualFee * SOURCE_RATE_FACTORS[level][plan]);

  return {
    level,
    annualFee,
    plan,
    rate,
    price,
    supported,
  };
}

type CleanupAction = () => void;

const installedRoots = new WeakMap<HTMLElement, CleanupAction>();

function rememberOnce(
  element: Element,
  key: string,
  restore: CleanupAction,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  let keys = seen.get(element);
  if (!keys) {
    keys = new Set<string>();
    seen.set(element, keys);
  }
  if (keys.has(key)) return;
  keys.add(key);
  actions.push(restore);
}

function rememberAttribute(
  element: Element,
  name: string,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const hadAttribute = element.hasAttribute(name);
  const oldValue = element.getAttribute(name);
  rememberOnce(
    element,
    `attribute:${name}`,
    () => {
      if (hadAttribute) element.setAttribute(name, oldValue ?? "");
      else element.removeAttribute(name);
    },
    seen,
    actions
  );
}

function rememberClass(
  element: Element,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const oldClassName = element.className;
  rememberOnce(
    element,
    "className",
    () => {
      element.className = oldClassName;
    },
    seen,
    actions
  );
}

function rememberText(
  element: Element,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const oldText = element.textContent;
  rememberOnce(
    element,
    "textContent",
    () => {
      element.textContent = oldText;
    },
    seen,
    actions
  );
}

function rememberProperty<T>(
  element: Element,
  key: string,
  read: () => T,
  restore: (value: T) => void,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const oldValue = read();
  rememberOnce(
    element,
    `property:${key}`,
    () => restore(oldValue),
    seen,
    actions
  );
}

function flowScope(root: HTMLElement): HTMLElement {
  if (
    root.matches(
      'main[data-product-id="school-flow-about"], main[data-original-flow-product="school"]'
    )
  )
    return root;

  return (
    root.querySelector<HTMLElement>(
      'main[data-product-id="school-flow-about"], main[data-original-flow-product="school"]'
    ) ?? root
  );
}

function normalizeLevel(value: string | null | undefined): SchoolLevel | null {
  const normalized = value?.trim().toLocaleLowerCase();
  return normalized === "kindergarten" ||
    normalized === "school" ||
    normalized === "university"
    ? normalized
    : null;
}

function displayLevel(level: SchoolLevel): string {
  return level === "kindergarten"
    ? "Kindergarten"
    : level === "university"
      ? "University"
      : "School";
}

function levelFromRadio(radio: HTMLInputElement): SchoolLevel | null {
  const fromValue = normalizeLevel(radio.value);
  if (fromValue) return fromValue;

  const label = radio.closest("label");
  return normalizeLevel(
    label?.querySelector<HTMLElement>(".sf-form-radio-text")?.textContent
  );
}

function parseFee(value: string): number | null {
  const normalized = value.replace(/\D/g, "");
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatFee(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
    useGrouping: true,
  }).format(value);
}

function typeOfSchooling(level: SchoolLevel): string {
  return SCHOOLING_CODES[level];
}

function todayISO(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseSchoolStartDate(
  value: string,
  today = todayISO(),
  max = "2030-12-31"
): string | null {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const iso = `${year}-${month}-${day}`;
  const date = new Date(`${iso}T00:00:00Z`);
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() + 1 !== Number(month) ||
    date.getUTCDate() !== Number(day)
  )
    return null;
  return iso < today || (max && iso > max) ? null : iso;
}

export function schoolPolicyEndDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  date.setUTCDate(date.getUTCDate() - 1);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function schoolQuoteContextFromQuery(query: string) {
  const params = new URLSearchParams(query);
  const code = params.get("typeOfSchooling");
  const level: SchoolLevel | null =
    code === "01"
      ? "kindergarten"
      : code === "02"
        ? "school"
        : code === "03"
          ? "university"
          : null;
  const rawDate = params.get("policyFromDate") ?? "";
  const iso = rawDate.match(
    /^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.000)?Z)?$/
  )?.[1];
  if (!level || !iso) return null;
  const [year, month, day] = iso.split("-");
  if (!parseSchoolStartDate(`${day}/${month}/${year}`, "2000-01-01"))
    return null;
  const annualFee = Number(params.get("sumInsured"));
  if (!calculateSchoolQuote(level, annualFee).supported) return null;
  return {
    level,
    annualFee,
    iso,
    instituteName: (params.get("instituteName") ?? "").slice(0, 160),
  };
}

/** Only the source's fee/date summary is changed; no customer data is populated. */
export function installSchoolSummaryContext(
  root: HTMLElement,
  query: string
): () => void {
  const context = schoolQuoteContextFromQuery(query);
  if (!context) return () => {};
  const previous = new Map<HTMLElement, string | null>();
  const replace = (node: HTMLElement, text: string) => {
    previous.set(node, node.textContent);
    node.textContent = text;
  };
  const start = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${context.iso}T00:00:00Z`));
  root.querySelectorAll<HTMLElement>("p").forEach(node => {
    const text = node.textContent?.trim() ?? "";
    if (text.startsWith("Annual tuition fee:"))
      replace(node, `Annual tuition fee: QAR ${formatFee(context.annualFee)}`);
    if (text.startsWith("Policy dates:"))
      replace(
        node,
        `Policy dates: ${start} – ${schoolPolicyEndDate(context.iso)}`
      );
  });
  root
    .querySelectorAll<HTMLElement>(".flow-banner__header,.flow-sidebar__header")
    .forEach(header => {
      const title = header.querySelector<HTMLElement>("h1,h2,h3,h4,h5,h6");
      if (title)
        replace(
          title,
          context.level === "school"
            ? "Primary or secondary school"
            : displayLevel(context.level)
        );
    });
  return () =>
    previous.forEach((text, node) => {
      node.textContent = text;
    });
}

function continuationHrefs(
  level: SchoolLevel,
  fee: number,
  iso: string,
  instituteName: string
): {
  source: string;
  local: string;
} {
  const query = new URLSearchParams({
    typeOfSchooling: typeOfSchooling(level),
    instituteName,
    sumInsured: String(Math.round(fee)),
    policyFromDate: `${iso}T00:00:00.000Z`,
  }).toString();
  return {
    source: `${SOURCE_PERSONAL_DETAILS_ORIGIN}${LOCAL_PERSONAL_DETAILS_PATH}?${query}`,
    local: `${LOCAL_PERSONAL_DETAILS_PATH}?${query}`,
  };
}

function setText(
  element: Element | null,
  value: string,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  if (!element) return;
  rememberText(element, seen, actions);
  element.textContent = value;
}

function setLocalLinkState(
  link: HTMLAnchorElement,
  calculation: SchoolQuoteCalculation,
  iso: string | null,
  instituteName: string,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const hrefs = continuationHrefs(
    calculation.level,
    calculation.annualFee,
    iso ?? todayISO(),
    instituteName
  );
  [
    "href",
    "data-source-href",
    "data-local-link",
    "aria-disabled",
    "tabindex",
  ].forEach(name => rememberAttribute(link, name, seen, actions));

  link.setAttribute("data-source-href", hrefs.source);
  if (calculation.supported) {
    // The displayed link is local; the exact public source URL remains in the
    // data-source-href evidence attribute.  No live URL is ever assigned.
    link.setAttribute("href", hrefs.local);
    link.setAttribute("data-local-link", "");
    link.setAttribute("aria-disabled", "false");
    link.removeAttribute("tabindex");
  } else {
    link.setAttribute("href", "#school-preview");
    link.removeAttribute("data-local-link");
    link.setAttribute("aria-disabled", "true");
    link.setAttribute("tabindex", "-1");
  }
}

function setRateHighlight(
  scope: HTMLElement,
  level: SchoolLevel,
  plan: SchoolPlan | null,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const headers = Array.from(
    scope.querySelectorAll<HTMLElement>('[data-sf-role="rate-col-header"]')
  );
  const cells = Array.from(
    scope.querySelectorAll<HTMLElement>('[data-sf-role="rate-cell"]')
  );
  [...headers, ...cells].forEach(element =>
    rememberClass(element, seen, actions)
  );

  headers.forEach(header =>
    header.classList.toggle("is-active", header.dataset.sfValue === plan)
  );
  cells.forEach(cell =>
    cell.classList.toggle(
      "is-active",
      plan !== null && cell.dataset.sfValue === `${level}-${plan}`
    )
  );
}

function appendSourceRateModal(scope: HTMLElement): {
  wrapper: HTMLElement;
  created: boolean;
} | null {
  const existing = scope.querySelector<HTMLElement>(
    '[data-sf-action="rate-table"]'
  );
  if (existing) return { wrapper: existing, created: false };

  // This markup is a checked-in source fragment, not user input.  It is loaded
  // with Vite's ?raw importer so no remote HTML or original script executes.
  const template = scope.ownerDocument.createElement("template");
  template.innerHTML = rateTableMarkup.trim();
  const wrapper = template.content.querySelector<HTMLElement>(
    '[data-sf-action="rate-table"]'
  );
  if (!wrapper) return null;

  scope.appendChild(wrapper);
  return { wrapper, created: true };
}

/**
 * Install local-only behavior for the public School About quote fragment.
 *
 * This adapter changes only the supplied DOM. It does not fetch, submit,
 * persist, call, or attach handlers for personal/identity data. Fee limits,
 * bands and rounding are the published calculator rules, not a private quote.
 */
export function installSchoolQuoteControls(
  root: HTMLElement,
  query = ""
): () => void {
  const previous = installedRoots.get(root);
  if (previous) previous();

  const queryContext = schoolQuoteContextFromQuery(query);
  const scope = flowScope(root);
  const seen = new WeakMap<Element, Set<string>>();
  const restoreActions: CleanupAction[] = [];
  const listenerRemovals: CleanupAction[] = [];
  const modalInfo = appendSourceRateModal(scope);
  const modalWrapper = modalInfo?.wrapper ?? null;
  const closeFocusTarget = { element: null as HTMLElement | null };

  const radios = Array.from(
    scope.querySelectorAll<HTMLInputElement>(
      'input[data-sf-role="level-radio"]'
    )
  );
  const feeInput = scope.querySelector<HTMLInputElement>(
    'input[data-sf-role="fee-input"]'
  );
  const dateInput = scope.querySelector<HTMLInputElement>(
    'input[data-sf-role="start-date"]'
  );
  const instituteInput = scope.querySelector<HTMLInputElement>(
    'input[data-sf-role="institute-name-input"]'
  );
  const endDate = scope.querySelector<HTMLElement>(
    '[data-sf-role="policy-end-date"]'
  );
  const feePresets = Array.from(
    scope.querySelectorAll<HTMLButtonElement>('[data-sf-role="fee-preset"]')
  );
  const title = scope.querySelector<HTMLElement>(
    '[data-sf-role="education-type-title"]'
  );
  const icons = Array.from(
    scope.querySelectorAll<HTMLElement>('[data-sf-role="education-type-icon"]')
  );
  const priceOutput = scope.querySelector<HTMLElement>(
    '[data-sf-role="price-output"]'
  );
  const feeError = scope.querySelector<HTMLElement>(
    '[data-sf-role="fee-error"]'
  );
  const educationFees = Array.from(
    scope.querySelectorAll<HTMLElement>('[data-sf-role="education-fee"]')
  );
  const priceRates = Array.from(
    scope.querySelectorAll<HTMLElement>('[data-sf-role="price-rate"]')
  );
  const continuePrices = Array.from(
    scope.querySelectorAll<HTMLElement>('[data-sf-role="continue-price"]')
  );
  const continueLinks = Array.from(
    scope.querySelectorAll<HTMLAnchorElement>(
      'a[data-sf-role="continue-button"]'
    )
  );

  if (modalWrapper) {
    rememberClass(modalWrapper, seen, restoreActions);
    rememberAttribute(modalWrapper, "aria-hidden", seen, restoreActions);
    modalWrapper.classList.add("is-hidden");
    modalWrapper.setAttribute("aria-hidden", "true");

    const modal = modalWrapper.querySelector<HTMLElement>(".qic-modal");
    if (modal) {
      rememberAttribute(modal, "role", seen, restoreActions);
      rememberAttribute(modal, "aria-modal", seen, restoreActions);
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
    }
  }

  const initialLevel =
    queryContext?.level ??
    radios
      .map(levelFromRadio)
      .find((level): level is SchoolLevel => level === "school") ??
    radios
      .map(levelFromRadio)
      .find((level): level is SchoolLevel => level !== null) ??
    "school";
  let selectedLevel: SchoolLevel = initialLevel;

  radios.forEach(radio => {
    const level = levelFromRadio(radio);
    if (!level) return;

    rememberAttribute(radio, "name", seen, restoreActions);
    rememberAttribute(radio, "value", seen, restoreActions);
    rememberAttribute(radio, "aria-disabled", seen, restoreActions);
    rememberProperty(
      radio,
      "disabled",
      () => radio.disabled,
      value => {
        radio.disabled = value;
      },
      seen,
      restoreActions
    );
    rememberProperty(
      radio,
      "checked",
      () => radio.checked,
      value => {
        radio.checked = value;
      },
      seen,
      restoreActions
    );

    radio.name = "attends";
    radio.value = level;
    radio.disabled = false;
    radio.removeAttribute("aria-disabled");

    const label = radio.closest<HTMLElement>("label");
    if (label) rememberClass(label, seen, restoreActions);

    const handleChange = () => {
      if (!radio.checked) return;
      selectedLevel = level;
      render();
    };
    radio.addEventListener("change", handleChange);
    listenerRemovals.push(() =>
      radio.removeEventListener("change", handleChange)
    );
  });

  if (feeInput) {
    rememberAttribute(feeInput, "aria-disabled", seen, restoreActions);
    rememberProperty(
      feeInput,
      "disabled",
      () => feeInput.disabled,
      value => {
        feeInput.disabled = value;
      },
      seen,
      restoreActions
    );
    rememberProperty(
      feeInput,
      "value",
      () => feeInput.value,
      value => {
        feeInput.value = value;
      },
      seen,
      restoreActions
    );
    feeInput.disabled = false;
    feeInput.removeAttribute("aria-disabled");
    if (queryContext) feeInput.value = formatFee(queryContext.annualFee);
    if (!feeInput.value.trim())
      feeInput.value = formatFee(SOURCE_CONFIRMED_FEE);

    const handleInput = () => {
      const fee = parseFee(feeInput.value);
      feeInput.value = fee === null ? "" : formatFee(fee);
      render();
    };
    feeInput.addEventListener("input", handleInput);
    listenerRemovals.push(() =>
      feeInput.removeEventListener("input", handleInput)
    );
  }

  feePresets.forEach(preset => {
    rememberClass(preset, seen, restoreActions);
    const value = Number(preset.dataset.sfValue);
    const handleClick = () => {
      if (!Number.isFinite(value) || !feeInput) return;
      feeInput.value = formatFee(value);
      feeInput.dispatchEvent(new Event("input", { bubbles: true }));
    };
    preset.addEventListener("click", handleClick);
    listenerRemovals.push(() =>
      preset.removeEventListener("click", handleClick)
    );
  });

  // Set the native initial state to the captured default School / QAR 45,000.
  radios.forEach(radio => {
    const level = levelFromRadio(radio);
    radio.checked = level === selectedLevel;
  });

  if (dateInput) {
    const oldValue = dateInput.value;
    const oldDisabled = dateInput.disabled;
    const oldReadonly = dateInput.readOnly;
    restoreActions.push(() => {
      dateInput.value = oldValue;
      dateInput.disabled = oldDisabled;
      dateInput.readOnly = oldReadonly;
    });
    dateInput.disabled = false;
    dateInput.readOnly = false;
    rememberAttribute(dateInput, "aria-disabled", seen, restoreActions);
    rememberAttribute(dateInput, "aria-invalid", seen, restoreActions);
    dateInput.removeAttribute("aria-disabled");
    if (queryContext) {
      const [year, month, day] = queryContext.iso.split("-");
      dateInput.value = `${day}/${month}/${year}`;
    }
    if (!dateInput.value) {
      const [year, month, day] = todayISO().split("-");
      dateInput.value = `${day}/${month}/${year}`;
    }
    const dateChanged = () => {
      const digits = dateInput.value.replace(/\D/g, "").slice(0, 8);
      dateInput.value = [
        digits.slice(0, 2),
        digits.slice(2, 4),
        digits.slice(4),
      ]
        .filter(Boolean)
        .join("/");
      render();
    };
    dateInput.addEventListener("input", dateChanged);
    listenerRemovals.push(() =>
      dateInput.removeEventListener("input", dateChanged)
    );
  }
  if (instituteInput) {
    if (queryContext) instituteInput.value = queryContext.instituteName;
    const instituteChanged = () => render();
    instituteInput.addEventListener("input", instituteChanged);
    listenerRemovals.push(() =>
      instituteInput.removeEventListener("input", instituteChanged)
    );
  }

  let render: () => void;
  // The event handlers above close over render; assigning it after setup keeps
  // initialization synchronous while avoiding a second public API surface.
  render = () => {
    const parsedFee = feeInput
      ? parseFee(feeInput.value)
      : SOURCE_CONFIRMED_FEE;
    const annualFee = parsedFee ?? 0;
    const iso = dateInput
      ? parseSchoolStartDate(
          dateInput.value,
          todayISO(),
          dateInput.max || "2030-12-31"
        )
      : todayISO();
    let calculation = calculateSchoolQuote(selectedLevel, annualFee);
    if (!iso)
      calculation = {
        ...calculation,
        supported: false,
        plan: null,
        rate: null,
        price: null,
      };
    if (dateInput) {
      rememberClass(dateInput, seen, restoreActions);
      dateInput.classList.toggle(
        "is-error",
        !iso && dateInput.value.length >= 10
      );
      dateInput.setAttribute(
        "aria-invalid",
        String(!iso && dateInput.value.length >= 10)
      );
    }
    setText(
      endDate,
      iso ? schoolPolicyEndDate(iso) : "...",
      seen,
      restoreActions
    );

    radios.forEach(radio => {
      const level = levelFromRadio(radio);
      radio.checked = level === selectedLevel;
      const label = radio.closest<HTMLElement>("label");
      if (label) {
        rememberClass(label, seen, restoreActions);
        label.classList.toggle("is-active", level === selectedLevel);
      }
    });

    setText(title, displayLevel(selectedLevel), seen, restoreActions);
    icons.forEach(icon => {
      rememberProperty(
        icon,
        "hidden",
        () => icon.hidden,
        value => {
          icon.hidden = value;
        },
        seen,
        restoreActions
      );
      icon.hidden = icon.dataset.sfValue !== selectedLevel;
    });

    const formattedFee = parsedFee === null ? "—" : formatFee(parsedFee);
    const displayRate =
      calculation.rate === null ? "—" : calculation.rate.toFixed(2);
    const displayPrice =
      annualFee > 75_000
        ? "Not covered"
        : calculation.price === null
          ? "—"
          : formatFee(calculation.price);

    setText(priceOutput, displayPrice, seen, restoreActions);
    const overLimit = annualFee > 75_000;
    for (const element of [priceOutput, feeError]) {
      if (!element) continue;
      rememberClass(element, seen, restoreActions);
      element.classList.toggle("u-text-error", overLimit);
    }
    const currency = scope.querySelector<HTMLElement>(
      '[data-sf-role="price-currency-label"]'
    );
    if (currency) {
      rememberClass(currency, seen, restoreActions);
      currency.classList.toggle("is-hidden", overLimit);
    }
    if (feeInput) {
      rememberClass(feeInput, seen, restoreActions);
      feeInput.classList.toggle(
        "is-error",
        overLimit || (parsedFee !== null && parsedFee < 1)
      );
    }
    educationFees.forEach(element =>
      setText(
        element,
        calculation.supported ? formattedFee : "—",
        seen,
        restoreActions
      )
    );
    priceRates.forEach(element =>
      setText(element, displayRate, seen, restoreActions)
    );
    continuePrices.forEach(element =>
      setText(
        element,
        calculation.supported ? displayPrice : "",
        seen,
        restoreActions
      )
    );
    setText(
      feeError,
      calculation.supported
        ? "Full price for one academic year. No age, no health questions, no add-ons."
        : annualFee > 75_000
          ? "Tuition above QAR 75,000 a year is outside this product. Lower the amount to see a price."
          : "Full price for one academic year. No age, no health questions, no add-ons.",
      seen,
      restoreActions
    );

    feePresets.forEach(preset => {
      const value = Number(preset.dataset.sfValue);
      rememberClass(preset, seen, restoreActions);
      preset.classList.toggle(
        "is-active",
        parsedFee !== null && value === parsedFee
      );
    });

    setRateHighlight(
      scope,
      selectedLevel,
      calculation.plan,
      seen,
      restoreActions
    );
    continueLinks.forEach(link =>
      setLocalLinkState(
        link,
        calculation,
        iso,
        instituteInput?.value.trim() ?? "",
        seen,
        restoreActions
      )
    );
  };

  const openRateTable = (event: Event) => {
    event.preventDefault();
    if (!modalWrapper) return;
    closeFocusTarget.element =
      event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    rememberClass(modalWrapper, seen, restoreActions);
    rememberAttribute(modalWrapper, "aria-hidden", seen, restoreActions);
    modalWrapper.classList.remove("is-hidden");
    modalWrapper.setAttribute("aria-hidden", "false");
    const closeButton = modalWrapper.querySelector<HTMLElement>(
      "button.qic-modal-close"
    );
    closeButton?.focus({ preventScroll: true });
  };

  const closeRateTable = (event?: Event) => {
    event?.preventDefault();
    if (!modalWrapper) return;
    modalWrapper.classList.add("is-hidden");
    modalWrapper.setAttribute("aria-hidden", "true");
    closeFocusTarget.element?.focus({ preventScroll: true });
    closeFocusTarget.element = null;
  };

  const openButtons = Array.from(
    scope.querySelectorAll<HTMLElement>('[data-sf-action="open-rate-table"]')
  );
  openButtons.forEach(button => {
    button.addEventListener("click", openRateTable);
    listenerRemovals.push(() =>
      button.removeEventListener("click", openRateTable)
    );
  });

  if (modalWrapper) {
    const backdropClose = (event: MouseEvent) => {
      if (event.target === modalWrapper) closeRateTable(event);
    };
    modalWrapper.addEventListener("click", backdropClose);
    listenerRemovals.push(() =>
      modalWrapper.removeEventListener("click", backdropClose)
    );

    const closeButtons = Array.from(
      modalWrapper.querySelectorAll<HTMLElement>(
        'button.qic-modal-close, [data-sf-action="close-modal"]'
      )
    );
    closeButtons.forEach(button => {
      button.addEventListener("click", closeRateTable);
      listenerRemovals.push(() =>
        button.removeEventListener("click", closeRateTable)
      );
    });

    const ownerDocument = scope.ownerDocument;
    const escapeClose = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !modalWrapper.classList.contains("is-hidden")
      )
        closeRateTable(event);
    };
    ownerDocument.addEventListener("keydown", escapeClose);
    listenerRemovals.push(() =>
      ownerDocument.removeEventListener("keydown", escapeClose)
    );
  }

  render();

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    listenerRemovals.forEach(remove => remove());
    if (modalInfo?.created) modalInfo.wrapper.remove();
    for (let index = restoreActions.length - 1; index >= 0; index -= 1)
      restoreActions[index]();
    installedRoots.delete(root);
  };

  installedRoots.set(root, cleanup);
  return cleanup;
}
