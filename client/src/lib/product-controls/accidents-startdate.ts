import type {
  AccidentsControlContext,
  AccidentsLocale,
  AccidentsProtectionChoice,
} from "./accidents";
import { getAccidentsFlowChoice } from "./accidents-flow-session";
import { saveAccidentsQuotePeriod } from "./accidents-quote-context";
import {
  accidentsIdDateAllowed,
  accidentsIdDateFormat,
  installAccidentsIdDateControls,
  type AccidentsIdDateBounds,
} from "./accidents-id-date";

/** Public UserInsuredPeriod: local today through the same day four years later. */
export function accidentsStartDateBounds(
  now = new Date()
): AccidentsIdDateBounds {
  return {
    min: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    max: new Date(now.getFullYear() + 4, now.getMonth(), now.getDate()),
  };
}
export const accidentsStartDateAllowed = accidentsIdDateAllowed;
export const accidentsStartDateFormat = accidentsIdDateFormat;
export function accidentsStartDatePath(locale: AccidentsLocale): string {
  return `/${locale}/personal-accident-insurance/user-startdate`;
}
export function accidentsStartDateBackPath(
  locale: AccidentsLocale,
  choice: AccidentsProtectionChoice | null
): string {
  return `/${locale}/personal-accident-insurance/${choice === "individual" ? "user-id" : "members"}`;
}
export function accidentsPeriodValid(value: string): value is "1" | "2" {
  return value === "1" || value === "2";
}
const required = { ar: "املأ الحقل", en: "Fill in the field" };

/** Source desktop-only DatePicker, including on phones; no provider callbacks. */
export function installAccidentsStartDateControls(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const scope = root.querySelector<HTMLElement>(".pab-user-startdate");
  const field = scope?.querySelector<HTMLInputElement>(
    ".datepicker-desktop__input"
  );
  const button = scope?.querySelector<HTMLButtonElement>("button.mainBtn");
  const radios = Array.from(
    scope?.querySelectorAll<HTMLInputElement>('input[name="countYears"]') ?? []
  );
  if (!scope || !field || !button || radios.length !== 2) return () => {};
  const document = root.ownerDocument;
  const initialMarkup = scope.innerHTML;
  const radioSnapshots = new Map(
    radios.map(
      radio =>
        [radio, { checked: radio.checked, disabled: radio.disabled }] as const
    )
  );
  const bounds = accidentsStartDateBounds();
  let period: "1" | "2" = "1";
  let disposed = false;
  const renderError = (invalid: boolean) => {
    const host = field.closest<HTMLElement>(".placeholder-container")!;
    host.classList.toggle("error", invalid);
    field.setAttribute("aria-invalid", String(invalid));
    let error = host.querySelector<HTMLElement>(
      ":scope > .error-input-message"
    );
    if (!invalid) {
      error?.remove();
      return;
    }
    if (!error) {
      error = document.createElement("div");
      error.className = "error-input-message";
      error.setAttribute("data-v-17812b4f", "");
      error.setAttribute("role", "alert");
      host.append(error);
    }
    error.textContent = ` ${required[context.locale]} `;
  };
  const date = installAccidentsIdDateControls(root, {
    locale: context.locale,
    scopeSelector: ".pab-user-startdate",
    fieldSelector: ".start_date",
    bounds,
    defaultDate: bounds.min,
    initialValue: bounds.min,
    questionHelp: false,
    idPrefix: "accidents-start-date",
    onHelp: () => undefined,
    onSelect: value => {
      const valid = !!value && accidentsStartDateAllowed(value, bounds);
      field.classList.toggle("acceptInp", valid);
      renderError(!valid);
      return valid;
    },
  });
  field.classList.add("acceptInp");
  radios.forEach(radio => {
    radio.disabled = false;
    radio.checked = radio.value === period;
    radio.autocomplete = "off";
  });
  button.disabled = false;
  button.type = "button";
  button.dataset.localAction = "accidents-startdate-continue";
  const advance = () => {
    date.close();
    const value = date.getValue();
    const valid =
      accidentsPeriodValid(period) &&
      !!value &&
      accidentsStartDateAllowed(value, bounds);
    renderError(!valid);
    if (!valid) {
      field.focus();
      return;
    }
    saveAccidentsQuotePeriod(context.locale, value!, Number(period) as 1 | 2);
    context.navigate(
      `/${context.locale}/personal-accident-insurance/user-contacts`
    );
  };
  const onChange = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !radios.includes(target))
      return;
    if (target.checked && accidentsPeriodValid(target.value))
      period = target.value;
    radios.forEach(radio => {
      radio.checked = radio.value === period;
    });
  };
  const onClick = (event: MouseEvent) => {
    if (!(event.target instanceof Element) || !scope.contains(event.target))
      return;
    if (event.target.closest(".return_rr")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      date.close();
      context.navigate(
        accidentsStartDateBackPath(
          context.locale,
          getAccidentsFlowChoice(context.locale)
        )
      );
    } else if (event.target.closest("button.mainBtn")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      advance();
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!(event.target instanceof Element)) return;
    if (
      event.target.closest(".return_rr") &&
      ["Enter", " "].includes(event.key)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      context.navigate(
        accidentsStartDateBackPath(
          context.locale,
          getAccidentsFlowChoice(context.locale)
        )
      );
    }
  };
  const back = scope.querySelector<HTMLElement>(".return_rr");
  back?.setAttribute("role", "button");
  if (back) back.tabIndex = 0;
  root.addEventListener("change", onChange, true);
  root.addEventListener("click", onClick, true);
  root.addEventListener("keydown", onKeyDown, true);
  return () => {
    if (disposed) return;
    disposed = true;
    date.dispose();
    period = "1";
    field.value = "";
    radioSnapshots.forEach((snapshot, radio) => {
      radio.checked = snapshot.checked;
      radio.disabled = snapshot.disabled;
    });
    root.removeEventListener("change", onChange, true);
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("keydown", onKeyDown, true);
    scope.innerHTML = initialMarkup;
  };
}
