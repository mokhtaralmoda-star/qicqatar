import { BUSINESS_TYPE_OPTIONS } from "../business-options";
import {
  BUSINESS_COVER_ROUTE,
  businessCoverRoutes,
  businessSelectedCovers,
  fillSummary,
  installHelp,
  type BusinessCoverageContext,
} from "./coverage";
import {
  BUSINESS_FIRE_SYSTEM_COUNT,
  businessCoverPage,
  businessLeadMode,
  businessProperties,
  businessPropertyTab,
  businessSafes,
  emptyBusinessProperty,
  emptyBusinessSafe,
  saveBusinessCoverPage,
  setBusinessProperties,
  setBusinessPropertyTab,
  setBusinessSafes,
  type BusinessCoverPageState,
  type BusinessPropertyDraft,
} from "./cover-store";
import {
  CHECKBOX_SVG,
  businessDropdownHtml,
  clearError,
  setError,
  syncFilled,
} from "./details";
import { businessAddonSelection, businessDetailsDraft } from "./details-store";
import { businessAddonsFor } from "./coverage";

/**
 * Local copy of the «Cover details» steps and the «We got your info!» result
 * of the business shield flow (b2b.qic.online/en/bs-inquiry/coverage/<route>).
 * The source is English only (even under /ar). Values stay in RAM; the last
 * «Continue» never sends anything, it only shows the button spinner.
 */
type Cleanup = () => void;
type Field = HTMLInputElement | HTMLTextAreaElement;

const FILL = "Fill in the field";
const CHOOSE = "Choose an option";
const FIDELITY_LIMIT = "Should be less than Annual aggregate limit";
const FORMS_BASE = "https://static.qic.online/travel/forms/";
const FORM_FILE: Record<string, string> = {
  "property-all-risks": "Property all risk.xlsx",
  "fidelity-guarantee": "Fidelity guarantee.xlsx",
  "group-personal-accident": "Group personal accident.xlsx",
  "workmen-compensation": "Workmen compensation.xlsx",
  machinery: "Machinery breakdown.xlsx",
  electronic: "Electronic equipment breakdown.xlsx",
  professional: "Professional indemnity.xlsx",
  "contractors-plant": "Contractors plant and equipment.xlsx",
};
const OTHER_KEYS = [
  "machinery",
  "electronic",
  "professional",
  "contractors-plant",
] as const;
const OPTIONAL_FIELD =
  /^money-insurance-safe-(brand|model|year-of-manufacture|type)-input-\d+$/;
const MAX_PROPERTIES = 5;
const MAX_SAFES = 5;
const SPINNER =
  '<svg data-v-1bb464ab="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" width="24" height="24" class="ds-base-loader" style="position:absolute;inset:0;margin:auto"><circle cx="12" cy="12" r="9" stroke="var(--ds-button-icon-color)" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="36 22"></circle></svg>';

type Tip = { head: string; body?: string[] };
const LOSS_RATIO_TIP: Tip = {
  head: "How to calculate loss ratio",
  body: [
    "Claims paid ÷ Premium paid × 100",
    "Example: claims of QAR 20,000 on premium of QAR 100,000 over 3 years = 20%",
  ],
};
const TIPS: Record<string, Tip> = {
  "property-occupancy-select-input": { head: "Restaurant, cafe, etc." },
  "business-interruption-indemnity-period-input": {
    head: "How long should we cover your lost income after a disaster? For instance, 12 months for a quick recovery, or 24 months for a slower recovery",
  },
  "money-insurance-max-cash-safe-input": {
    head: "The highest amount expected in your safe at any time",
  },
  "money-insurance-max-cash-transit-input": {
    head: "The highest amount expected during transport at any time",
  },
  "money-insurance-annual-cash-movement-input": {
    head: "Total cash handled across all transactions in a year",
  },
  "fidelity-guarantee-employees-with-cash-input": {
    head: "Number of employees with access to cash",
  },
  "fidelity-guarantee-limit-per-employee-input": {
    head: "Coverage for a loss caused by one employee",
  },
  "fidelity-guarantee-max-cash-amount-input": {
    head: "Total yearly coverage for all losses",
  },
  "employee-injury-annual-payroll-input": {
    head: "Estimated annual salary budget for all employees",
  },
  "accidents-loss-ratio-input": LOSS_RATIO_TIP,
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const digitsOf = (text: string) => text.replace(/\D/g, "");
const group = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const amountOf = (text: string) => Number(digitsOf(text) || 0);

function kindOf(field: Field): "money" | "digits" | "number" | "text" {
  if (field.tagName === "TEXTAREA") return "text";
  const input = field as HTMLInputElement;
  const test = input.dataset.test ?? "";
  if (input.type === "number") return "number";
  if (input.getAttribute("inputmode") === "numeric") return "digits";
  if (test === "amount-of-coverage-input") return "money";
  if (input.getAttribute("maxlength") === "20") return "money";
  return "text";
}

function setValue(field: Field, value: string): void {
  field.value = value;
  field.setAttribute("value", value);
  syncFilled(field as HTMLInputElement);
}

function sanitize(field: Field): void {
  const kind = kindOf(field);
  if (kind === "text" || kind === "number") return;
  const caret = field.selectionStart ?? field.value.length;
  const before = digitsOf(field.value.slice(0, caret)).length;
  const digits = digitsOf(field.value);
  const next = kind === "money" ? group(digits) : digits;
  if (next === field.value) return;
  field.value = next;
  let seen = 0;
  let at = 0;
  while (at < next.length && seen < before) {
    if (/\d/.test(next[at])) seen += 1;
    at += 1;
  }
  try {
    field.setSelectionRange(at, at);
  } catch {
    /* some input types have no caret */
  }
}

export function installBusinessCover(
  main: HTMLElement,
  context: BusinessCoverageContext
): Cleanup {
  const step = main.dataset.businessStep;
  if (step !== "cover" && step !== "result") return () => {};
  const disposers: Cleanup[] = [];
  const timers: number[] = [];
  const base = `/${context.locale}/bs-inquiry`;
  const isResult = step === "result";
  const route = main.dataset.businessCover ?? "result";
  const listen = (
    target: EventTarget,
    name: string,
    handler: (event: never) => void,
    capture = false
  ) => {
    target.addEventListener(name, handler as EventListener, capture);
    disposers.push(() =>
      target.removeEventListener(name, handler as EventListener, capture)
    );
  };
  const template = (kind: "tpl" | "proto", name: string): string => {
    const node = main.querySelector<HTMLTemplateElement>(
      `template[data-local-${kind}="${name}"]`
    );
    return node?.innerHTML ?? "";
  };
  const leftColumn = () =>
    main.querySelector<HTMLElement>(".flow-coverage__wrapper > div");

  // ---- flow position ---------------------------------------------------------
  const routes = (() => {
    const list = businessCoverRoutes();
    if (!isResult && !list.includes(route)) {
      list.push(route);
      const order = Object.values(BUSINESS_COVER_ROUTE);
      list.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    }
    return Array.from(new Set(list));
  })();
  const index = routes.indexOf(route);
  const nextPath = () => `${base}/coverage/${routes[index + 1] ?? "result"}`;
  const backPath = () =>
    index > 0
      ? `${base}/coverage/${routes[index - 1]}`
      : `${base}/coverage/addons`;

  // ---- header progress + sidebar ---------------------------------------------
  const renderProgress = () => {
    const bar = main.querySelector<HTMLElement>(".ds-progress-bar-named");
    if (!bar || isResult) return;
    bar.style.cssText = `--bcd25080: 3; --v028843f7: 4; --v1902c566: 3; --v7a6ef130: ${routes.length}; --v865e1a2a: ${index + 1}; --v9e2a57fe: ${index + 2};`;
  };
  const renderSidebar = () => {
    const list = main.querySelector<HTMLElement>("[data-local-cover-list]");
    if (list) {
      const covers =
        isResult && businessLeadMode() ? [] : businessSelectedCovers();
      list.innerHTML = covers
        .map(cover => {
          const target = BUSINESS_COVER_ROUTE[cover.key];
          const at = routes.indexOf(target);
          const state = isResult
            ? "done"
            : target === route
              ? "progress"
              : at !== -1 && at < index
                ? "done"
                : "todo";
          return template("proto", state).replace(
            "{{name}}",
            escapeHtml(cover.name)
          );
        })
        .join("");
    }
    const addonList = main.querySelector<HTMLElement>(
      "[data-local-addon-list]"
    );
    const addonWrap = main.querySelector<HTMLElement>(
      "[data-local-addon-wrap]"
    );
    if (addonList) {
      const picked = businessAddonSelection();
      const names = businessAddonsFor(businessDetailsDraft().businessType)
        .filter(item => picked.includes(item.key))
        .map(item => item.name);
      if (names.length === 0) addonWrap?.remove();
      else
        addonList.innerHTML = names
          .map(name =>
            template("proto", "addon").replace("{{name}}", escapeHtml(name))
          )
          .join("");
    }
  };

  // ---- errors ----------------------------------------------------------------
  const errorList = (message: string): HTMLUListElement => {
    const ul = document.createElement("ul");
    ul.setAttribute("data-v-71767c25", "");
    ul.className = "ds-errors-list text-small-regular";
    ul.dataset.businessDetailsError = "true";
    const li = document.createElement("li");
    li.setAttribute("data-v-71767c25", "");
    li.className = "ds-errors-list__item";
    li.dataset.test = "ErrorsListItem";
    li.textContent = message;
    ul.append(li);
    return ul;
  };
  const radioLabels = (name: string) =>
    Array.from(
      main.querySelectorAll<HTMLElement>(
        `label.ds-base-radio-button[name="${name}"]`
      )
    );
  const clearRadioError = (name: string) => {
    const labels = radioLabels(name);
    labels.forEach(label =>
      label.classList.remove("ds-base-radio-button--error")
    );
    labels[0]?.parentElement
      ?.querySelectorAll("[data-business-details-error]")
      .forEach(node => node.remove());
  };
  const setRadioError = (name: string) => {
    clearRadioError(name);
    const labels = radioLabels(name);
    labels.forEach(label => label.classList.add("ds-base-radio-button--error"));
    labels[0]?.after(errorList(CHOOSE));
  };
  const radioValue = (name: string): string => {
    const on = radioLabels(name).find(label =>
      label.classList.contains("ds-base-radio-button--checked")
    );
    return on?.querySelector<HTMLInputElement>("input")?.value ?? "";
  };
  const selectRadio = (label: HTMLElement) => {
    const name = label.getAttribute("name") ?? "";
    radioLabels(name).forEach(item => {
      const on = item === label;
      item.classList.toggle("ds-base-radio-button--checked", on);
      const input = item.querySelector<HTMLInputElement>("input");
      if (!input) return;
      input.checked = on;
      if (on) input.setAttribute("checked", "");
      else input.removeAttribute("checked");
    });
    clearRadioError(name);
  };
  const setCheckbox = (input: HTMLInputElement, checked: boolean) => {
    input.checked = checked;
    const mark = input
      .closest(".ds-base-checkbox")
      ?.querySelector(".ds-base-checkbox__checkmark");
    if (mark) mark.innerHTML = checked ? CHECKBOX_SVG : "";
  };

  // ---- accidents block -------------------------------------------------------
  const accidents = () =>
    main.querySelector<HTMLElement>("section.accident-experience");
  const setAccidentYes = (show: boolean) => {
    const section = accidents();
    if (!section) return;
    const open = section.querySelector(".accident-experience__wrapper--wide");
    if (show && !open)
      section.insertAdjacentHTML("beforeend", template("tpl", "accident-yes"));
    else if (!show && open) open.remove();
  };

  // ---- properties (property-all-risks page) ----------------------------------
  const isProperty = route === "property-all-risks";
  const defaultOccupancy = () => businessDetailsDraft().businessType;
  let props: BusinessPropertyDraft[] = [];
  let removing: number | null = null;
  let tab: 0 | 1 = 0;
  let dropdown: HTMLElement | null = null;
  const formContainer = () =>
    main.querySelector<HTMLElement>(".property-details__form-container");
  const propertyFooter = () =>
    main.querySelector<HTMLElement>(".property-details__footer");
  const propertyOf = (node: Element): number => {
    const holder = node.closest<HTMLElement>("[data-local-prop]");
    return holder ? Number(holder.dataset.localProp) : -1;
  };
  const totalOf = (p: BusinessPropertyDraft) =>
    amountOf(p.building) +
    amountOf(p.furniture) +
    p.stock.reduce((sum, item) => sum + amountOf(item.v), 0) +
    p.other.reduce((sum, item) => sum + amountOf(item.v), 0);
  const refreshTotal = (holder: HTMLElement, p: BusinessPropertyDraft) => {
    const node = holder.querySelector<HTMLElement>(
      '[data-test="property-total-sum-insured"]'
    );
    if (node) node.textContent = group(String(totalOf(p)));
  };
  const itemHtml = (kind: "stock" | "other", at: number) =>
    template("tpl", kind).replace(
      new RegExp(`(property-${kind}-item-[a-z-]+?)-0(?=["-])`, "g"),
      `$1-${at}`
    );
  const formHtml = (at: number) =>
    template("tpl", "form")
      .replace(/fire-system-(\d)-0/g, `fire-system-$1-${at}`)
      .replace(/name="fire-system-0"/g, `name="fire-system-${at}"`)
      .replace(/(goods|cctv|noc)-0/g, `$1-${at}`);
  const fillForm = (holder: HTMLElement, p: BusinessPropertyDraft) => {
    const set = (test: string, value: string) => {
      const field = holder.querySelector<Field>(`[data-test="${test}"]`);
      if (field) setValue(field, value);
    };
    set("property-full-address-input", p.address);
    set("property-occupancy-select-input", p.occupancy);
    set("property-building-age-input", p.age);
    set("property-building-value-input", p.building);
    set("property-furniture-equipment-value-input", p.furniture);
    (["stock", "other"] as const).forEach(kind => {
      const addButton = holder.querySelector<HTMLElement>(
        `[data-test="property-${kind}-add-item-button"]`
      );
      const slot = addButton?.parentElement;
      p[kind].forEach((item, at) => {
        const row = document.createElement("div");
        row.innerHTML = itemHtml(kind, at);
        const node = row.firstElementChild;
        if (!node || !slot) return;
        slot.before(node);
        const d = node.querySelector<Field>(
          `[data-test="property-${kind}-item-description-input-${at}"]`
        );
        const v = node.querySelector<Field>(
          `[data-test="property-${kind}-item-value-input-${at}"]`
        );
        if (d) setValue(d, item.d);
        if (v) setValue(v, item.v);
      });
    });
    (["hazards", "cctv", "noc"] as const).forEach(key => {
      const value = p[key];
      if (!value) return;
      const label = holder.querySelector<HTMLElement>(
        `label[data-test="property-${key}-radio-${value}"]`
      );
      if (label) selectRadio(label);
    });
    const amount = holder.querySelector<HTMLElement>(
      ".ds-base-counter__amount"
    );
    if (amount) amount.textContent = String(p.guards);
    holder
      .querySelector<HTMLButtonElement>(
        '[data-test="property-guards-counter-decrease"]'
      )
      ?.toggleAttribute("disabled", p.guards <= 0);
    holder
      .querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
      .forEach((box, at) => setCheckbox(box, Boolean(p.fire[at])));
    refreshTotal(holder, p);
  };
  const renderProperties = (focus?: string) => {
    const container = formContainer();
    if (!container) return;
    container.innerHTML = "";
    if (tab === 1) {
      container.innerHTML = template("tpl", "excel");
      propertyFooter()?.style.setProperty("display", "none");
    } else {
      propertyFooter()?.style.removeProperty("display");
      props.forEach((p, at) => {
        const holder = document.createElement("div");
        if (p.saved && !p.open) {
          holder.innerHTML = template("tpl", "row")
            .replace("{{n}}", String(at + 1))
            .replace("{{title}}", escapeHtml(p.address))
            .replace("{{sub}}", escapeHtml(p.occupancy));
        } else {
          holder.innerHTML = template("tpl", "form")
            ? `<div data-local-slot="">${formHtml(at)}</div>`
            : "";
        }
        let node: HTMLElement | null =
          holder.firstElementChild as HTMLElement | null;
        if (!node) return;
        if (!(p.saved && !p.open)) {
          node = node.firstElementChild as HTMLElement;
          if (props.length > 1) {
            const head = document.createElement("div");
            head.innerHTML = template("tpl", "header")
              .replace("{{title}}", `Property ${at + 1} of ${props.length}`)
              .replace("{{i}}", String(at));
            node.insertBefore(head.firstElementChild!, node.firstChild);
          }
          if (removing === at) {
            const hide = node.querySelector<HTMLElement>(
              `[data-test="property-container-remove-property-${at}-button"]`
            );
            hide?.style.setProperty("display", "none");
            node.style.paddingBottom = "var(--spacing-7)";
            node.querySelector(".property-form")?.remove();
            node.querySelector(".property-container__submit")?.remove();
            node.insertAdjacentHTML("beforeend", template("tpl", "removebar"));
          }
        }
        node.dataset.localProp = String(at);
        if (!(p.saved && !p.open) && removing !== at) fillForm(node, p);
        container.append(node);
      });
    }
    if (focus)
      container.querySelector<HTMLElement>(`[data-test="${focus}"]`)?.focus();
    main
      .querySelectorAll<HTMLElement>('[data-test^="property-details-tabs-"]')
      .forEach(button =>
        button.classList.toggle(
          "ds-tab--active",
          button.dataset.test === `property-details-tabs-${tab}`
        )
      );
  };
  const validateForm = (holder: HTMLElement, p: BusinessPropertyDraft) => {
    let first: HTMLElement | null = null;
    const mark = (node: HTMLElement | null) => {
      if (node && !first) first = node;
    };
    holder
      .querySelectorAll<Field>(
        "input.ds-base-input__field:not([readonly]), textarea.ds-base-input__field"
      )
      .forEach(field => {
        if (field.value.trim()) return;
        setError(field, FILL);
        mark(field);
      });
    (["hazards", "cctv", "noc"] as const).forEach((key, at) => {
      if (p[key]) return;
      const name = `${["goods", "cctv", "noc"][at]}-${propertyOf(holder)}`;
      setRadioError(name);
      mark(radioLabels(name)[0] ?? null);
    });
    if (!p.fire.some(Boolean)) {
      const boxes = Array.from(
        holder.querySelectorAll<HTMLElement>(".property-form__checkbox-item")
      );
      boxes.forEach(box => {
        box.classList.add("property-form__checkbox-item--error");
        box
          .querySelector("input")
          ?.classList.add("ds-base-checkbox__input--error");
      });
      const list = holder.querySelector(".property-form__grid-list");
      if (list && !list.nextElementSibling) list.after(errorList(CHOOSE));
      mark(boxes[0] ?? null);
    }
    return first as HTMLElement | null;
  };
  const savePropertyAt = (at: number): HTMLElement | null => {
    const holder = formContainer()?.querySelector<HTMLElement>(
      `[data-local-prop="${at}"]`
    );
    const p = props[at];
    if (!holder || !p) return null;
    const bad = validateForm(holder, p);
    if (bad) return bad;
    p.saved = true;
    p.open = false;
    return null;
  };
  const openForms = () =>
    props.map((p, at) => ({ p, at })).filter(({ p }) => !p.saved || p.open);
  const syncPropertyField = (field: Field) => {
    const at = propertyOf(field);
    const p = props[at];
    if (!p) return;
    const test = field.dataset.test ?? "";
    const holder = field.closest<HTMLElement>("[data-local-prop]")!;
    if (test === "property-full-address-input") p.address = field.value;
    else if (test === "property-building-age-input") p.age = field.value;
    else if (test === "property-building-value-input") p.building = field.value;
    else if (test === "property-furniture-equipment-value-input")
      p.furniture = field.value;
    else {
      const m = test.match(
        /^property-(stock|other)-item-(description|value)-input-(\d+)$/
      );
      if (m) {
        const item = p[m[1] as "stock" | "other"][Number(m[3])];
        if (item) {
          if (m[2] === "description") item.d = field.value;
          else item.v = field.value;
        }
      }
    }
    refreshTotal(holder, p);
  };

  // ---- safes (money page) ----------------------------------------------------
  const isMoney = route === "money-insurance";
  let safeList = isMoney ? businessSafes() : [];
  const safeHolder = () =>
    main.querySelector<HTMLElement>(".money-insurance__safe")?.parentElement ??
    null;
  const renderSafes = () => {
    const host = safeHolder();
    if (!host) return;
    host.innerHTML = "";
    safeList.forEach((safe, at) => {
      const wrap = document.createElement("div");
      wrap.innerHTML = template("tpl", "safe")
        .replace(
          /(money-insurance-safe-[a-z-]+-(?:input|checkbox)-)0/g,
          `$1${at}`
        )
        .replace(
          /money-safe-different-address-0/g,
          `money-safe-different-address-${at}`
        );
      const node = wrap.firstElementChild as HTMLElement;
      if (safeList.length > 1) {
        const head = document.createElement("div");
        head.innerHTML = template("tpl", "safehead")
          .replace("{{n}}", String(at + 1))
          .replace(
            /money-insurance-safe-remove-0/g,
            `money-insurance-safe-remove-${at}`
          );
        node.insertBefore(head.firstElementChild!, node.firstChild);
      }
      const set = (test: string, value: string) => {
        const field = node.querySelector<Field>(
          `[data-test="money-insurance-safe-${test}-input-${at}"]`
        );
        if (field) setValue(field, value);
      };
      set("brand", safe.brand);
      set("model", safe.model);
      set("year-of-manufacture", safe.year);
      set("type", safe.type);
      const box = node.querySelector<HTMLInputElement>(
        'input[type="checkbox"]'
      );
      if (box) setCheckbox(box, safe.different);
      if (safe.different) {
        const hold = document.createElement("div");
        hold.innerHTML = template("tpl", "location").replace(
          /money-insurance-safe-different-location-input-0/g,
          `money-insurance-safe-different-location-input-${at}`
        );
        const form = node.querySelector(".money-insurance__form-wrapper");
        const loc = hold.firstElementChild;
        if (form && loc) {
          form.append(loc);
          set("different-location", safe.location);
        }
      }
      host.append(node);
    });
  };
  const syncSafeField = (field: Field) => {
    const m = (field.dataset.test ?? "").match(
      /^money-insurance-safe-(brand|model|year-of-manufacture|type|different-location)-input-(\d+)$/
    );
    if (!m) return;
    const safe = safeList[Number(m[2])];
    if (!safe) return;
    if (m[1] === "brand") safe.brand = field.value;
    else if (m[1] === "model") safe.model = field.value;
    else if (m[1] === "year-of-manufacture") safe.year = field.value;
    else if (m[1] === "type") safe.type = field.value;
    else safe.location = field.value;
  };

  // ---- generic page state ----------------------------------------------------
  const isStatic = (node: Element) => !node.closest(".property-container");
  const collect = (): BusinessCoverPageState => {
    const state: BusinessCoverPageState = {
      fields: {},
      radios: {},
      checks: {},
    };
    main
      .querySelectorAll<Field>(
        ".flow-coverage__wrapper input.ds-base-input__field, .flow-coverage__wrapper textarea.ds-base-input__field"
      )
      .forEach(field => {
        const test = field.dataset.test;
        if (test && isStatic(field) && !/-safe-/.test(test))
          state.fields[test] = field.value;
      });
    main
      .querySelectorAll<HTMLElement>(
        "label.ds-base-radio-button--checked[name]"
      )
      .forEach(label => {
        if (!isStatic(label)) return;
        const name = label.getAttribute("name") ?? "";
        state.radios[name] =
          label.querySelector<HTMLInputElement>("input")?.value ?? "";
      });
    return state;
  };
  const restore = () => {
    if (isProperty) {
      props = businessProperties().map(p => ({
        ...p,
        stock: p.stock.map(i => ({ ...i })),
        other: p.other.map(i => ({ ...i })),
        fire: [...p.fire],
      }));
      if (props.length === 0)
        props = [emptyBusinessProperty(defaultOccupancy())];
      tab = businessPropertyTab();
      renderProperties();
    }
    if (isMoney) {
      safeList = businessSafes().map(s => ({ ...s }));
      if (safeList.length === 0) safeList = [emptyBusinessSafe()];
      renderSafes();
    }
    const saved = businessCoverPage(route);
    if (!saved) return;
    Object.entries(saved.radios).forEach(([name, value]) => {
      const label = main.querySelector<HTMLElement>(
        `label.ds-base-radio-button[name="${name}"] input[value="${value}"]`
      )?.parentElement;
      if (!label) return;
      selectRadio(label);
      if (name === "accidents") setAccidentYes(value === "yes");
    });
    Object.entries(saved.fields).forEach(([test, value]) => {
      const field = main.querySelector<Field>(`[data-test="${test}"]`);
      if (field && value) setValue(field, value);
    });
  };
  const persist = () => {
    saveBusinessCoverPage(route, collect());
    if (isProperty) {
      setBusinessProperties(props);
      setBusinessPropertyTab(tab);
    }
    if (isMoney) setBusinessSafes(safeList);
  };

  // ---- validation of the static part of the page -----------------------------
  const scrollTo = (node: HTMLElement | null) => {
    if (!node) return;
    node.scrollIntoView?.({ block: "center", behavior: "smooth" });
  };
  const validatePage = (): HTMLElement | null => {
    let first: HTMLElement | null = null;
    const mark = (node: HTMLElement | null) => {
      if (node && !first) first = node;
    };
    main
      .querySelectorAll<Field>(
        "input.ds-base-input__field:not([readonly]), textarea.ds-base-input__field"
      )
      .forEach(field => {
        if (!isStatic(field)) return;
        const test = field.dataset.test ?? "";
        if (OPTIONAL_FIELD.test(test)) return;
        if (field.value.trim()) return;
        setError(field, FILL);
        mark(field);
      });
    if (route === "fidelity-guarantee") {
      const limit = main.querySelector<Field>(
        '[data-test="fidelity-guarantee-limit-per-employee-input"]'
      );
      const total = main.querySelector<Field>(
        '[data-test="fidelity-guarantee-max-cash-amount-input"]'
      );
      if (
        limit &&
        total &&
        limit.value &&
        total.value &&
        amountOf(limit.value) > amountOf(total.value)
      ) {
        setError(limit, FIDELITY_LIMIT);
        mark(limit);
      }
    }
    const names = new Set<string>();
    main
      .querySelectorAll<HTMLElement>("label.ds-base-radio-button[name]")
      .forEach(label => {
        if (isStatic(label)) names.add(label.getAttribute("name") ?? "");
      });
    names.forEach(name => {
      if (radioValue(name)) return;
      setRadioError(name);
      mark(radioLabels(name)[0] ?? null);
    });
    return first;
  };
  const validateProperties = (): HTMLElement | null => {
    let first: HTMLElement | null = null;
    if (tab === 1) return null;
    openForms().forEach(({ at }) => {
      const bad = savePropertyAt(at);
      if (bad && !first) first = bad;
    });
    if (!first) {
      renderProperties();
    }
    return first;
  };

  // ---- tooltips ---------------------------------------------------------------
  let tip: HTMLElement | null = null;
  const hideTip = () => {
    tip?.remove();
    tip = null;
  };
  const showTip = (icon: HTMLElement) => {
    hideTip();
    const input = icon
      .closest(".ds-base-input")
      ?.querySelector<HTMLElement>("[data-test]:is(input, textarea)");
    const content = TIPS[input?.dataset.test ?? ""];
    if (!content) return;
    const body = content.body
      ? `<div data-v-7def5537="" class="ds-tooltip__content caption-medium">${content.body
          .map(line => `<p>${escapeHtml(line)}</p>`)
          .join("")}</div>`
      : "";
    const holder = document.createElement("div");
    holder.innerHTML = `<div data-v-7def5537="" data-v-8d0740c3="" class="ds-tooltip__container ds-tooltip__container--top" style="--v66c5616d: var(--colorBgSrfPrimary); --v2b80272a: 360px; --v7b8f320a: var(--colorTxtSrfPrimary); --e3b7846a: var(--colorTxtSrfSecondary);"><div data-v-7def5537="" class="ds-tooltip__inner"><div data-v-7def5537="" class="ds-tooltip__header text-small-medium">${escapeHtml(content.head)}</div>${body}</div><div data-v-7def5537="" class="ds-tooltip__arrow"></div></div>`;
    tip = holder.firstElementChild as HTMLElement;
    main.append(tip);
    const rect = icon.getBoundingClientRect();
    const box = tip.getBoundingClientRect();
    const left = Math.max(
      8,
      Math.min(
        window.innerWidth - box.width - 8,
        rect.left + rect.width / 2 - box.width / 2
      )
    );
    tip.style.top = `${rect.top - box.height - 8}px`;
    tip.style.insetInlineStart = `${left}px`;
  };

  // ---- navigation / Continue -------------------------------------------------
  let sending = false;
  const goNext = () => {
    if (sending) return;
    persist();
    if (index < routes.length - 1 || routes.length === 0) {
      context.navigate(nextPath());
      return;
    }
    // last cover: the source posts the application (spinner), then shows «result»
    const button = main.querySelector<HTMLButtonElement>(
      ".company-bar__footer-action button"
    );
    sending = true;
    if (button) {
      button.style.position = "relative";
      button
        .querySelector(".ds-base-button__content")
        ?.classList.add("ds-base-button--loading");
      button.insertAdjacentHTML("afterbegin", SPINNER);
    }
    timers.push(
      window.setTimeout(() => context.navigate(`${base}/coverage/result`), 900)
    );
  };
  const onContinue = () => {
    if (route === "other") return goNext();
    let bad: HTMLElement | null = null;
    if (isProperty) bad = validateProperties();
    const pageBad = validatePage();
    bad = bad ?? pageBad;
    if (bad) {
      scrollTo(bad);
      return;
    }
    goNext();
  };
  const download = (file: string) => {
    window.open(
      `${FORMS_BASE}${encodeURIComponent(file)}`,
      "_blank",
      "noopener"
    );
  };

  // ---- dropdown (property occupancy) -----------------------------------------
  const closeDropdown = () => {
    if (!dropdown) return;
    const host = dropdown.parentElement;
    dropdown.remove();
    dropdown = null;
    host
      ?.querySelectorAll(".ds-base-input__wrapper--focus")
      .forEach(n => n.classList.remove("ds-base-input__wrapper--focus"));
    host
      ?.querySelector(".ds-base-select__arrow--active")
      ?.classList.remove("ds-base-select__arrow--active");
  };
  const openDropdown = (host: HTMLElement, at: number) => {
    closeDropdown();
    const wrap = host.querySelector<HTMLElement>(".ds-base-input__wrapper");
    const holder = document.createElement("div");
    holder.innerHTML = businessDropdownHtml(
      props[at]?.occupancy ?? "",
      host.offsetWidth,
      "property-occupancy-select-dropdown"
    );
    dropdown = holder.firstElementChild as HTMLElement;
    dropdown.dataset.localProp = String(at);
    dropdown.style.top = `${(wrap?.offsetTop ?? 0) + (wrap?.offsetHeight ?? 56) + 4}px`;
    host.append(dropdown);
    wrap?.classList.add("ds-base-input__wrapper--focus");
  };

  // ---- events ----------------------------------------------------------------
  listen(main, "input", (event: Event) => {
    const field = (event.target as Element | null)?.closest<Field>(
      "input.ds-base-input__field, textarea.ds-base-input__field"
    );
    if (!field || !main.contains(field)) return;
    sanitize(field);
    syncFilled(field as HTMLInputElement);
    clearError(field);
    if (field.dataset.test?.startsWith("fidelity-guarantee-")) {
      const limit = main.querySelector<Field>(
        '[data-test="fidelity-guarantee-limit-per-employee-input"]'
      );
      if (limit) clearError(limit);
    }
    if (isProperty) syncPropertyField(field);
    if (isMoney) syncSafeField(field);
  });
  listen(main, "focusin", (event: Event) => {
    const field = (event.target as Element | null)?.closest<Field>(
      "input.ds-base-input__field, textarea.ds-base-input__field"
    );
    if (!field || field.readOnly) return;
    field
      .closest(".ds-base-input__wrapper")
      ?.classList.add("ds-base-input__wrapper--focus");
    field.classList.add("ds-base-input__field--focus");
  });
  listen(main, "focusout", (event: Event) => {
    const field = (event.target as Element | null)?.closest<Field>(
      "input.ds-base-input__field, textarea.ds-base-input__field"
    );
    if (!field) return;
    field
      .closest(".ds-base-input__wrapper")
      ?.classList.remove("ds-base-input__wrapper--focus");
    field.classList.remove("ds-base-input__field--focus");
  });
  listen(main, "change", (event: Event) => {
    const box = event.target as HTMLInputElement | null;
    if (!box || box.type !== "checkbox") return;
    setCheckbox(box, box.checked);
    const item = box.closest<HTMLElement>(".property-form__checkbox-item");
    if (item) {
      const holder = box.closest<HTMLElement>("[data-local-prop]");
      const p = holder ? props[Number(holder.dataset.localProp)] : null;
      const at = Number(box.id.split("-")[2]) - 1;
      if (p && at >= 0) p.fire[at] = box.checked;
      if (holder && p?.fire.some(Boolean)) {
        holder
          .querySelectorAll(".property-form__checkbox-item--error")
          .forEach(n =>
            n.classList.remove("property-form__checkbox-item--error")
          );
        holder
          .querySelectorAll(".ds-base-checkbox__input--error")
          .forEach(n => n.classList.remove("ds-base-checkbox__input--error"));
        holder
          .querySelector(".property-form__grid-list")
          ?.nextElementSibling?.remove();
      }
      return;
    }
    // money page: «This safe is at a different address»
    const m = (box.dataset.test ?? "").match(
      /^money-insurance-safe-different-address-checkbox-(\d+)$/
    );
    if (m && isMoney) {
      const safe = safeList[Number(m[1])];
      if (safe) {
        safe.different = box.checked;
        const keep = main.querySelector<HTMLElement>(".money-insurance__safe");
        void keep;
        renderSafes();
        if (box.checked)
          main
            .querySelector<HTMLElement>(
              `[data-test="money-insurance-safe-different-location-input-${m[1]}"]`
            )
            ?.focus();
      }
    }
  });
  listen(main, "mouseover", (event: MouseEvent) => {
    const icon = (event.target as Element | null)?.closest<HTMLElement>(
      ".ds-tooltip"
    );
    if (icon && main.contains(icon)) showTip(icon);
  });
  listen(main, "mouseout", (event: MouseEvent) => {
    const icon = (event.target as Element | null)?.closest<HTMLElement>(
      ".ds-tooltip"
    );
    if (icon && !icon.contains(event.relatedTarget as Node | null)) hideTip();
  });
  listen(document, "mousedown", (event: MouseEvent) => {
    if (
      dropdown &&
      !(event.target as Element | null)?.closest(
        "[data-test='property-occupancy-select']"
      )
    )
      closeDropdown();
  });
  listen(document, "keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      closeDropdown();
      hideTip();
    }
  });
  listen(
    main,
    "click",
    (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target || !main.contains(target)) return;
      const stop = () => {
        event.preventDefault();
        event.stopPropagation();
      };
      const logo = target.closest('[data-test="logo-link"]');
      if (logo) {
        stop();
        context.navigate(`/${context.locale}/business-shield`);
        return;
      }
      // radio cards
      const radio = target.closest<HTMLElement>("label.ds-base-radio-button");
      if (radio && main.contains(radio)) {
        stop();
        selectRadio(radio);
        const name = radio.getAttribute("name") ?? "";
        if (name === "accidents")
          setAccidentYes(
            radio.querySelector<HTMLInputElement>("input")?.value === "yes"
          );
        const holder = radio.closest<HTMLElement>("[data-local-prop]");
        const p = holder ? props[Number(holder.dataset.localProp)] : null;
        const test = radio.dataset.test ?? "";
        const m = test.match(/^property-(hazards|cctv|noc)-radio-(yes|no)$/);
        if (p && m)
          p[m[1] as "hazards" | "cctv" | "noc"] = m[2] as "yes" | "no";
        return;
      }
      if (target.closest(".flow-section__button-back")) {
        stop();
        persist();
        context.navigate(backPath());
        return;
      }
      if (target.closest(".company-bar__footer-action button")) {
        stop();
        onContinue();
        return;
      }
      // «Back to main page» / «Call 8 000 742» of the result page
      if (isResult) {
        const body = target.closest(".insurance-result__body button");
        if (body) {
          stop();
          context.navigate(`/${context.locale}/business-shield`);
          return;
        }
        if (target.closest(".insurance-result__footer-right button")) {
          stop();
          // User request: no external hand-off (tel:) from this site.
        }
        return;
      }
      // Download buttons
      const dl = target.closest<HTMLElement>(".coverage-download__btn");
      if (dl) {
        stop();
        const card = dl.closest<HTMLElement>("[data-local-other]");
        download(
          card
            ? (FORM_FILE[card.dataset.localOther ?? ""] ?? "")
            : (FORM_FILE[route] ?? "")
        );
        return;
      }
      if (isProperty) {
        const tabButton = target.closest<HTMLElement>(
          '[data-test^="property-details-tabs-"]'
        );
        if (tabButton) {
          stop();
          const next = tabButton.dataset.test?.endsWith("-1") ? 1 : 0;
          if (next !== tab) {
            tab = next;
            removing = null;
            renderProperties();
          }
          return;
        }
        const select = target.closest<HTMLElement>(
          '[data-test="property-occupancy-select"]'
        );
        const option = target.closest<HTMLElement>(
          "[data-local-business-dropdown] .ds-dropdown-option"
        );
        if (option) {
          stop();
          const at = Number(
            option.closest<HTMLElement>("[data-local-prop]")?.dataset.localProp
          );
          const p = props[at];
          const host = option.closest<HTMLElement>(
            '[data-test="property-occupancy-select"]'
          );
          const field = host?.querySelector<Field>("input");
          if (p && field) {
            p.occupancy = option.dataset.value ?? "";
            setValue(field, p.occupancy);
          }
          closeDropdown();
          return;
        }
        if (select) {
          stop();
          if (dropdown) closeDropdown();
          else openDropdown(select, propertyOf(select));
          return;
        }
        const holder = target.closest<HTMLElement>("[data-local-prop]");
        const at = holder ? Number(holder.dataset.localProp) : -1;
        const p = at >= 0 ? props[at] : undefined;
        const test =
          target.closest<HTMLElement>("[data-test]")?.dataset.test ?? "";
        const addItem = target.closest<HTMLElement>(
          '[data-test="property-stock-add-item-button"], [data-test="property-other-add-item-button"]'
        );
        if (addItem && p) {
          stop();
          const kind = addItem.dataset.test?.includes("stock")
            ? "stock"
            : "other";
          p[kind].push({ d: "", v: "" });
          renderProperties(
            `property-${kind}-item-description-input-${p[kind].length - 1}`
          );
          return;
        }
        const removeItem = target.closest<HTMLElement>(
          '[data-test^="property-stock-item-remove-"], [data-test^="property-other-item-remove-"]'
        );
        if (removeItem && p) {
          stop();
          const m = (removeItem.dataset.test ?? "").match(
            /^property-(stock|other)-item-remove-(\d+)$/
          );
          if (m) p[m[1] as "stock" | "other"].splice(Number(m[2]), 1);
          renderProperties();
          return;
        }
        const stepper = target.closest<HTMLElement>(
          '[data-test="property-guards-counter-increase"], [data-test="property-guards-counter-decrease"]'
        );
        if (stepper && p && holder) {
          stop();
          if (stepper.hasAttribute("disabled")) return;
          p.guards = Math.max(
            0,
            p.guards + (stepper.dataset.test?.endsWith("increase") ? 1 : -1)
          );
          const amount = holder.querySelector(".ds-base-counter__amount");
          if (amount) amount.textContent = String(p.guards);
          holder
            .querySelector('[data-test="property-guards-counter-decrease"]')
            ?.toggleAttribute("disabled", p.guards <= 0);
          return;
        }
        const submit = target.closest(".property-container__submit button");
        if (submit && holder) {
          stop();
          const bad = savePropertyAt(at);
          if (bad) scrollTo(bad);
          else {
            renderProperties();
            formContainer()?.scrollIntoView?.({
              block: "start",
              behavior: "smooth",
            });
          }
          return;
        }
        const row = target.closest<HTMLElement>(".property");
        if (row && holder && p) {
          stop();
          p.open = true;
          renderProperties();
          return;
        }
        if (test.startsWith("property-container-remove-property-")) {
          stop();
          removing = at;
          renderProperties();
          return;
        }
        const bar = target.closest<HTMLElement>(".property-container__remove");
        if (bar && holder) {
          const button = target.closest<HTMLElement>("button");
          if (button) {
            stop();
            const confirm = button.classList.contains(
              "ds-base-button--outline"
            );
            if (confirm) {
              props.splice(at, 1);
              if (props.length === 0)
                props.push(emptyBusinessProperty(defaultOccupancy()));
            }
            removing = null;
            renderProperties();
          }
          return;
        }
        const add = target.closest(".property-details__footer button");
        if (add) {
          stop();
          if (props.length >= MAX_PROPERTIES) return;
          const bad = validateProperties();
          if (bad) {
            scrollTo(bad);
            return;
          }
          props.push(emptyBusinessProperty(defaultOccupancy()));
          renderProperties();
          return;
        }
      }
      if (isMoney) {
        const add = target.closest(".money-insurance__footer button");
        if (add) {
          stop();
          if (safeList.length < MAX_SAFES) {
            safeList.push(emptyBusinessSafe());
            renderSafes();
          }
          return;
        }
        const remove = target.closest<HTMLElement>(
          '[data-test^="money-insurance-safe-remove-"]'
        );
        if (remove) {
          stop();
          const at = Number(remove.dataset.test?.split("-").pop());
          safeList.splice(at, 1);
          if (safeList.length === 0) safeList.push(emptyBusinessSafe());
          renderSafes();
        }
      }
    },
    true
  );
  listen(
    main,
    "keydown",
    (event: KeyboardEvent) => {
      const target = event.target as Element | null;
      if (event.key !== "Enter" || !target) return;
      if (target.closest("textarea, button, a")) return;
      if (isResult) return;
      event.preventDefault();
    },
    true
  );

  fillSummary(main);
  renderProgress();
  renderSidebar();
  installHelp(main, disposers);
  if (!isResult) {
    if (route === "other") {
      const picked = businessSelectedCovers().map(item => item.key);
      OTHER_KEYS.forEach(key => {
        const card = main.querySelector<HTMLElement>(
          `[data-local-other="${key}"]`
        );
        if (!card) return;
        if (!picked.includes(key)) card.remove();
      });
    }
    restore();
  }
  return () => {
    if (!isResult) persist();
    hideTip();
    closeDropdown();
    timers.forEach(id => window.clearTimeout(id));
    for (const dispose of disposers.splice(0)) dispose();
  };
}

// keep BUSINESS_TYPE_OPTIONS referenced for the occupancy list
void BUSINESS_TYPE_OPTIONS;
void BUSINESS_FIRE_SYSTEM_COUNT;
