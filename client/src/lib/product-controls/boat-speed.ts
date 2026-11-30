import type { BoatProductControlContext } from "./boat";
import { installBoatChoiceShell } from "./boat-choice-shell";
import { boatDetailPath } from "./boat-details-routes";
import { readBoatDetails, rememberBoatDetails } from "./boat-details-session";

export const BOAT_SPEED_ROUTE = "boat-yacht-insurance/boat-speed";
export function boatSpeedPath(locale: "ar" | "en"): string {
  return `/${locale}/${BOAT_SPEED_ROUTE}`;
}

/** Source ### mask: three digit slots, not an underwriting min/max rule. */
export function maskBoatSpeed(value: string): string {
  return value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, "")
    .slice(0, 3);
}

/** Current-DOM speed form only; shared shell owns back/help/phone separately. */
export function installBoatSpeedControls(
  root: HTMLElement,
  context: BoatProductControlContext
): () => void {
  const selector = 'main[data-product-id="boat-flow-speed"]';
  const main = root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
  const form = main?.querySelector<HTMLFormElement>("form.boxForm_step5");
  const input = form?.querySelector<HTMLInputElement>("input.mainInp");
  const field = input?.closest<HTMLElement>(".placeholder-container");
  const error = field?.querySelector<HTMLElement>(".error-input-message");
  const clear = field?.querySelector<HTMLButtonElement>(".clearInput");
  const clearArea = clear?.parentElement;
  if (!main || !form || !input || !field || !error || !clear || !clearArea)
    return () => {};
  const disposeShell = installBoatChoiceShell(root, context, {
    productId: "boat-flow-speed",
    marker: "speed",
    backPath: `/${context.locale}/boat-yacht-insurance/boat-type`,
    onChoice: () => {},
  });
  let touched = false;
  let focused = false;
  let disposed = false;
  input.disabled = false;
  input.value = maskBoatSpeed(readBoatDetails(context.locale).speed ?? "");
  const render = (): void => {
    const invalid = touched && input.value.length === 0;
    field.classList.toggle("error", invalid);
    input.classList.toggle("acceptInp", input.value.length > 0);
    input.setAttribute("aria-invalid", String(invalid));
    if (invalid) input.setAttribute("aria-describedby", error.id);
    else input.removeAttribute("aria-describedby");
    error.hidden = !invalid;
    clear.hidden = !focused || input.value.length === 0;
  };
  const onInput = (): void => {
    if (disposed) return;
    const caret = input.selectionStart ?? input.value.length;
    const nextCaret = maskBoatSpeed(input.value.slice(0, caret)).length;
    input.value = maskBoatSpeed(input.value);
    input.setSelectionRange(nextCaret, nextCaret);
    touched = false; // BaseInput onInput calls validation.$reset().
    render();
  };
  const onFocus = (): void => {
    focused = true;
    render();
  };
  const onBlur = (): void => {
    focused = false;
    render();
  };
  const onClearMouseDown = (event: MouseEvent): void => {
    event.preventDefault(); // Source keeps field focus while clearing.
    event.stopPropagation();
  };
  const onClick = (event: MouseEvent): void => {
    if (disposed || !(event.target instanceof Element)) return;
    // Do not let the generic captured-page action owner handle this native form.
    if (event.target.closest("button")) event.stopPropagation();
    if (!clearArea.contains(event.target)) return;
    event.preventDefault();
    input.value = ""; // Source clearInput does not reset touched validation.
    render();
  };
  const onSubmit = (event: SubmitEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (disposed) return;
    touched = true;
    render();
    if (!input.value.length) return;
    rememberBoatDetails(context.locale, { speed: input.value });
    context.navigate(boatDetailPath(context.locale, "boat-name"));
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" || event.isComposing || disposed) return;
    event.preventDefault();
    event.stopPropagation();
    form.requestSubmit();
  };
  input.addEventListener("input", onInput);
  input.addEventListener("change", onInput);
  input.addEventListener("focus", onFocus);
  input.addEventListener("blur", onBlur);
  input.addEventListener("keydown", onKeyDown);
  clearArea.addEventListener("mousedown", onClearMouseDown);
  form.addEventListener("click", onClick, true);
  form.addEventListener("submit", onSubmit, true);
  render();
  return () => {
    if (disposed) return;
    disposed = true;
    input.removeEventListener("input", onInput);
    input.removeEventListener("change", onInput);
    input.removeEventListener("focus", onFocus);
    input.removeEventListener("blur", onBlur);
    input.removeEventListener("keydown", onKeyDown);
    clearArea.removeEventListener("mousedown", onClearMouseDown);
    form.removeEventListener("click", onClick, true);
    form.removeEventListener("submit", onSubmit, true);
    input.value = "";
    touched = false;
    focused = false;
    render();
    disposeShell();
  };
}
