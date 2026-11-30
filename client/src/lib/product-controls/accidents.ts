import landingArMarkup from "./accidents/landing-ar.html?raw";
import landingEnMarkup from "./accidents/landing-en.html?raw";
import { installAccidentsDobControls } from "./accidents-dob";
import { installAccidentsGenderControls } from "./accidents-gender";
import { installAccidentsNationalityControls } from "./accidents-nationality";
import { installAccidentsUserIdControls } from "./accidents-user-id";
import { installAccidentsMembersControls } from "./accidents-members";
import { installAccidentsStartDateControls } from "./accidents-startdate";
import { installAccidentsContactsControls } from "./accidents-contacts";
import { installAccidentsPlansControls } from "./accidents-plans";
import { installAccidentsQuoteControls } from "./accidents-quote";
import {
  beginAccidentsFlow,
  saveAccidentsName,
} from "./accidents-flow-session";

export type AccidentsLocale = "ar" | "en";
export type AccidentsProtectionChoice =
  | "individual"
  | "family"
  | "worker"
  | "family-worker";
export type AccidentsRouteKind =
  | "landing"
  | "name-gate"
  | "dob"
  | "gender"
  | "nationality"
  | "user-id"
  | "members"
  | "startdate"
  | "contacts"
  | "plans"
  | "quote"
  | "unknown";

export type AccidentsControlContext = {
  locale: AccidentsLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

const installedRoots = new WeakMap<HTMLElement, () => void>();

// The saved accidents captures publish no query parameters at this boundary.
// Keep an explicit empty allow-list so private or invented values cannot leak
// into the local URL while preserving any future source-confirmed keys here.
const SOURCE_QUERY_KEYS: readonly string[] = [];

const nameValidationCopy = {
  ar: { required: "املأ الحقل", invalid: "صيغة غير صالحة" },
  en: { required: "Fill in the field", invalid: "Invalid format" },
};

const unobservedBranchCopy = {
  ar: "لم تُرصد المرحلة العامة التالية لهذا الفرع؛ لم يحدث انتقال أو طلب عرض.",
  en: "The next public stage for this branch was not observed; no transition or quote request was made.",
};

const englishEmptyChoiceCopy = {
  ar: "لم تُلتقط رسالة التحقق الإنجليزية لاختيار الحماية؛ لم يحدث انتقال.",
  en: "The English empty-choice validation copy was not captured; no transition occurred.",
};

function routePath(route: string): string {
  return (route.split(/[?#]/, 1)[0] ?? "")
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}

/** Classify only accidents routes backed by the saved public captures. */
export function accidentsRouteKind(route: string): AccidentsRouteKind {
  const path = routePath(route);
  if (path === "personal-accident-insurance/quote") return "quote";
  if (path === "personal-accident-insurance/payment-select-plan")
    return "plans";
  if (path === "personal-accident-insurance/user-contacts") return "contacts";
  if (path === "personal-accident-insurance/user-startdate") return "startdate";
  if (path === "personal-accident-insurance/members") return "members";
  if (path === "personal-accident-insurance/user-id") return "user-id";
  if (path === "personal-accident-insurance/user-nationality")
    return "nationality";
  if (path === "personal-accident-insurance/user-gender") return "gender";
  if (path === "personal-accident-insurance/user-dob") return "dob";
  if (path === "personal-accident-insurance/user-name") return "name-gate";
  if (
    path === "personal-accident-insurance" ||
    path === "personal-accident-insurance/flow"
  )
    return "landing";
  return "unknown";
}

function sourceQuerySuffix(route: string): string {
  const queryStart = route.indexOf("?");
  const hashStart = route.indexOf("#");
  const start =
    queryStart < 0
      ? -1
      : hashStart < 0
        ? queryStart
        : Math.min(queryStart, hashStart);
  if (start < 0) return "";

  const rawQuery = route.slice(
    start + 1,
    hashStart >= 0 ? hashStart : undefined
  );
  const sourceQuery = new URLSearchParams();
  const input = new URLSearchParams(rawQuery);
  SOURCE_QUERY_KEYS.forEach(key => {
    input.getAll(key).forEach(value => sourceQuery.append(key, value));
  });
  const encoded = sourceQuery.toString();
  return encoded ? `?${encoded}` : "";
}

/**
 * Return the only observed public continuation. Domestic-staff branches stop
 * at the captured landing boundary because their next route was not observed.
 */
export function accidentsContinuationPath(
  locale: AccidentsLocale,
  choice: string | null | undefined,
  route = ""
): string | null {
  if (choice !== "individual" && choice !== "family") return null;
  return `/${locale}/personal-accident-insurance/user-name${sourceQuerySuffix(route)}`;
}

// Source UserNameForm: reject an invalid edit atomically, rather than stripping
// individual characters. Validated names may enter temporary same-flow RAM,
// but never URLs, storage, history state, logging or a service request.
const sourceNameCharacters = /^([a-zA-Z-\s']|[\u0621-\u064a])*$/;
export function accidentsNameEdit(previous: string, next: string): string {
  return sourceNameCharacters.test(next) ? next : previous;
}
export function accidentsNameValid(value: string): boolean {
  return (
    Boolean(value.trim()) &&
    sourceNameCharacters.test(value) &&
    !/^[\s-_]+$/.test(value)
  );
}
export function accidentsNameDobPath(locale: AccidentsLocale): string {
  return `/${locale}/personal-accident-insurance/user-dob`;
}

function landingMarkup(locale: AccidentsLocale): string {
  return locale === "ar" ? landingArMarkup : landingEnMarkup;
}

function sourceAttributeSnapshot(element: Element, name: string) {
  return {
    present: element.hasAttribute(name),
    value: element.getAttribute(name),
  };
}

function restoreAttribute(
  element: Element,
  name: string,
  snapshot: { present: boolean; value: string | null }
): void {
  if (snapshot.present) element.setAttribute(name, snapshot.value ?? "");
  else element.removeAttribute(name);
}

function landingForm(
  root: HTMLElement,
  locale: AccidentsLocale
): {
  form: HTMLElement;
  created: HTMLElement | null;
} | null {
  const existing = root.querySelector<HTMLElement>(
    '.offer-pab__form[data-local-template="landing"], .offer-pab__form'
  );
  if (existing) return { form: existing, created: null };

  const hero = root.querySelector<HTMLElement>(".offer-pab");
  const wrapper = hero?.querySelector<HTMLElement>(".offer-pab__wrapper");
  if (!wrapper) return null;

  const template = root.ownerDocument.createElement("template");
  template.innerHTML = landingMarkup(locale).trim();
  const form = template.content.querySelector<HTMLElement>(".offer-pab__form");
  if (!form) return null;

  const emptySlot = Array.from(wrapper.children).find(
    child =>
      child instanceof HTMLElement &&
      child.tagName.toLowerCase() === "div" &&
      child.className.trim() === "" &&
      child.childElementCount === 0
  );
  (emptySlot instanceof HTMLElement ? emptySlot : wrapper).appendChild(form);
  return { form, created: form };
}

function insertArabicAlert(form: HTMLElement): {
  alert: HTMLElement;
  created: boolean;
} {
  const existing = form.querySelector<HTMLElement>(".form-pab__alert");
  if (existing) return { alert: existing, created: false };

  const document = form.ownerDocument;
  const alert = document.createElement("div");
  alert.className =
    "ds-alert ds-alert--horizontal ds-alert--warning form-pab__alert";
  alert.setAttribute("data-test", "AlertQC");
  const content = document.createElement("div");
  content.className = "ds-alert__content";
  const text = document.createElement("div");
  text.className = "ds-alert__text";
  const subtitle = document.createElement("span");
  subtitle.className = "ds-alert__text-subtitle text-small-medium";
  subtitle.textContent = "اختر تأمينك للمتابعة";
  text.appendChild(subtitle);
  content.appendChild(text);
  alert.appendChild(content);

  const button = form.querySelector<HTMLButtonElement>("button.form-pab__btn");
  if (button?.parentElement) button.parentElement.insertBefore(alert, button);
  else form.appendChild(alert);
  return { alert, created: true };
}

function installLanding(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const materialized = landingForm(root, context.locale);
  if (!materialized) return () => {};
  const { form, created } = materialized;
  const radios = Array.from(
    form.querySelectorAll<HTMLInputElement>('input[name="pab-form"]')
  );
  const button = form.querySelector<HTMLButtonElement>("button.form-pab__btn");
  if (!button || radios.length === 0) {
    if (created) created.remove();
    return () => {};
  }

  let alert: HTMLElement | null = form.querySelector(".form-pab__alert");
  const createdAlerts: HTMLElement[] = [];
  const showArabicEmptyChoice = () => {
    if (context.locale !== "ar") {
      context.onNotice(englishEmptyChoiceCopy[context.locale]);
      return;
    }
    const result = insertArabicAlert(form);
    alert = result.alert;
    if (result.created) createdAlerts.push(result.alert);
    alert.hidden = false;
    alert.removeAttribute("aria-hidden");
  };
  const hideAlert = () => {
    if (!alert) return;
    alert.hidden = true;
    alert.setAttribute("aria-hidden", "true");
  };

  const onRadioChange = () => hideAlert();
  radios.forEach(radio => radio.addEventListener("change", onRadioChange));

  // Capture-phase ownership is intentional: Home's generic quote/demo handler
  // must not replace the source protection-choice transition.
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLButtonElement>("button.form-pab__btn");
    if (!trigger || !form.contains(trigger)) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    const choice = radios.find(radio => radio.checked)?.value ?? null;
    if (!choice) {
      showArabicEmptyChoice();
      return;
    }

    const next = accidentsContinuationPath(
      context.locale,
      choice,
      context.route
    );
    if (next) {
      beginAccidentsFlow(context.locale, choice as AccidentsProtectionChoice);
      context.navigate(next);
      return;
    }
    context.onNotice(unobservedBranchCopy[context.locale]);
  };

  root.addEventListener("click", onClick, true);
  return () => {
    root.removeEventListener("click", onClick, true);
    radios.forEach(radio => radio.removeEventListener("change", onRadioChange));
    createdAlerts.forEach(node => node.remove());
    if (created) created.remove();
  };
}

function nameGateScope(root: HTMLElement): HTMLElement | null {
  return (
    root.querySelector<HTMLElement>(
      "[data-original-flow-form], .boxForm_step3"
    ) ?? null
  );
}

function installNameGate(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const scope = nameGateScope(root);
  if (!scope) return () => {};

  const fields = Array.from(
    scope.querySelectorAll<HTMLInputElement>(
      'input[data-local-field="sensitive-name"], input.mainInp.bigMainInp'
    )
  ).slice(0, 2);
  const gate = scope.querySelector<HTMLButtonElement>(
    "[data-original-flow-gate], button.mainBtn"
  );
  if (fields.length === 0 && !gate) return () => {};

  const fieldStates = fields.map(field => ({
    field,
    disabled: field.disabled,
    readOnly: field.readOnly,
    attributes: new Map(
      [
        "aria-disabled",
        "aria-invalid",
        "autocomplete",
        "data-private",
        "data-hj-suppress",
      ].map(name => [name, sourceAttributeSnapshot(field, name)] as const)
    ),
  }));
  fieldStates.forEach(({ field }) => {
    // Names are ordinary local preview inputs. They remain DOM-only and are
    // copied to temporary same-flow RAM only on validated continuation.
    field.disabled = false;
    field.readOnly = false;
    field.value = "";
    field.removeAttribute("aria-disabled");
    field.setAttribute("autocomplete", "off");
    field.setAttribute("data-private", "true");
    field.setAttribute("data-hj-suppress", "");
  });
  const acceptedValues = new Map(fields.map(field => [field, ""]));
  const onInput = (event: Event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement) || !acceptedValues.has(field))
      return;
    field.value = accidentsNameEdit(
      acceptedValues.get(field) ?? "",
      field.value
    );
    acceptedValues.set(field, field.value);
    field.setCustomValidity("");
    field.removeAttribute("aria-invalid");
  };
  const advance = () => {
    if (fields.length !== 2) return;
    const invalid = fields.filter(field => !accidentsNameValid(field.value));
    fields.forEach(field => {
      const copy = nameValidationCopy[context.locale];
      const valid = accidentsNameValid(field.value);
      field.setCustomValidity(
        valid ? "" : field.value.trim() ? copy.invalid : copy.required
      );
      field.setAttribute("aria-invalid", String(!valid));
    });
    if (invalid.length) {
      invalid[0].focus();
      invalid[0].reportValidity();
      return;
    }
    saveAccidentsName(context.locale, fields[0].value, fields[1].value);
    context.navigate(accidentsNameDobPath(context.locale));
  };

  const gateDisabled = gate?.disabled ?? false;
  const gateAttributes = gate
    ? new Map(
        ["aria-disabled", "data-local-action"].map(
          name => [name, sourceAttributeSnapshot(gate, name)] as const
        )
      )
    : null;
  if (gate) {
    gate.disabled = false;
    gate.setAttribute("aria-disabled", "false");
    gate.setAttribute("data-local-action", "accidents-name-continue");
  }

  const onGateClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLButtonElement>(
      "[data-original-flow-gate], button.mainBtn"
    );
    if (!trigger || !scope.contains(trigger)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    advance();
  };
  const onSubmit = (event: SubmitEvent) => {
    const form = event.target;
    if (
      !(form instanceof HTMLFormElement) ||
      !(form === scope || scope.contains(form))
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    advance();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (
      event.key !== "Enter" ||
      !fields.includes(event.target as HTMLInputElement)
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    advance();
  };

  root.addEventListener("input", onInput, true);
  root.addEventListener("click", onGateClick, true);
  root.addEventListener("submit", onSubmit, true);
  root.addEventListener("keydown", onKeyDown, true);
  return () => {
    root.removeEventListener("input", onInput, true);
    root.removeEventListener("click", onGateClick, true);
    root.removeEventListener("submit", onSubmit, true);
    root.removeEventListener("keydown", onKeyDown, true);
    acceptedValues.clear();
    fieldStates.forEach(({ field, disabled, readOnly, attributes }) => {
      field.disabled = disabled;
      field.readOnly = readOnly;
      // Never restore a captured or typed personal name into the DOM.
      field.value = "";
      field.setCustomValidity("");
      attributes.forEach((snapshot, name) =>
        restoreAttribute(field, name, snapshot)
      );
    });
    if (gate && gateAttributes) {
      gate.disabled = gateDisabled;
      gateAttributes.forEach((snapshot, name) =>
        restoreAttribute(gate, name, snapshot)
      );
    }
  };
}

/**
 * Install only the public accidents behavior proven by the saved captures.
 * Call after generic control enabling and before generic flow click/submit
 * listeners so the capture-phase guards own the source CTA and name gate.
 */
export function installAccidentsControls(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const previous = installedRoots.get(root);
  if (previous) previous();

  const kind = accidentsRouteKind(context.route);
  const isMembers =
    kind === "members" ||
    root.querySelector(
      ".pab-members, [data-product-id='accidents-flow-members']"
    ) !== null;
  const isUserId =
    !isMembers &&
    (kind === "user-id" ||
      root.querySelector(
        ".pab-user-id, [data-product-id='accidents-flow-user-id']"
      ) !== null);
  const isNationality =
    !isMembers &&
    !isUserId &&
    (kind === "nationality" ||
      root.querySelector(
        ".pab-user-nationality, [data-product-id='accidents-flow-user-nationality']"
      ) !== null);
  const isGender =
    !isMembers &&
    !isUserId &&
    !isNationality &&
    (kind === "gender" ||
      root.querySelector(
        ".pab-user-gender, [data-product-id='accidents-flow-user-gender']"
      ) !== null);
  const isDob =
    !isMembers &&
    !isUserId &&
    !isNationality &&
    !isGender &&
    (kind === "dob" ||
      root.querySelector(
        ".pab-user-dob, [data-product-id='accidents-flow-user-dob']"
      ) !== null);
  const isNameGate =
    !isMembers &&
    !isUserId &&
    !isNationality &&
    !isGender &&
    !isDob &&
    (kind === "name-gate" ||
      root.querySelector(
        ".pab-user-name, [data-product-id='accidents-flow-user-name']"
      ) !== null);
  const isLanding =
    !isMembers &&
    !isUserId &&
    !isNationality &&
    !isGender &&
    !isDob &&
    !isNameGate &&
    (kind === "landing" ||
      root.querySelector(".offer-pab__form, .offer-pab") !== null);

  const cleanup =
    kind === "quote"
      ? installAccidentsQuoteControls(root, context)
      : kind === "plans"
        ? installAccidentsPlansControls(root, context)
        : kind === "contacts"
          ? installAccidentsContactsControls(root, context)
          : kind === "startdate"
            ? installAccidentsStartDateControls(root, context)
            : isMembers
              ? installAccidentsMembersControls(root, context)
              : isUserId
                ? installAccidentsUserIdControls(root, context)
                : isNationality
                  ? installAccidentsNationalityControls(root, context)
                  : isGender
                    ? installAccidentsGenderControls(root, context)
                    : isDob
                      ? installAccidentsDobControls(root, context)
                      : isNameGate
                        ? installNameGate(root, context)
                        : isLanding
                          ? installLanding(root, context)
                          : () => {};
  installedRoots.set(root, cleanup);
  return () => {
    const current = installedRoots.get(root);
    if (current !== cleanup) return;
    cleanup();
    installedRoots.delete(root);
  };
}

// Static public-template contract for the recovered landing screens. The
// contract is data-only and keeps the parent integration on the same local
// adapter without adding network, storage, or runtime source dependencies.
export {
  RECOVERED_ACCIDENTS_LANDING_CONTROLS,
  RECOVERED_ACCIDENTS_SCREEN_FILES,
  recoveredAccidentsScreenFiles,
} from "./accidents/recovered-landing";
