import checkIcon from "../../public/qic-holder-assets/check.svg?raw";

/** Native QIC radio state; no personal values leave the supplied page. */
export function syncVisitorHolderGenderRadio(radio: HTMLInputElement): void {
  radio
    .closest<HTMLElement>(".ds-base-radio-button")
    ?.classList.toggle("ds-base-radio-button--checked", radio.checked);
  radio.setAttribute("aria-checked", String(radio.checked));
}

/** Every new installation starts with the source enum and its default male value. */
export function resetVisitorHolderGender(
  male: HTMLInputElement,
  female: HTMLInputElement
): void {
  male.value = "1";
  female.value = "2";
  male.checked = true;
  female.checked = false;
  syncVisitorHolderGenderRadio(male);
  syncVisitorHolderGenderRadio(female);
}

export function visitorHolderShowsValid(
  value: string,
  valid: boolean,
  focused: boolean
): boolean {
  return Boolean(value && valid && !focused);
}

/** InputQC applies focus to the wrapper and the native field, not only its wrapper. */
export function syncVisitorHolderInputFocus(
  field: HTMLInputElement,
  focused: boolean
): void {
  field
    .closest<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.toggle("ds-base-input__wrapper--focus", focused);
  field.classList.toggle("ds-base-input__field--focus", focused);
}

/** Mirror InputQC's non-empty, valid, non-focused check state and native icon. */
export function syncVisitorHolderInputValid(
  field: HTMLInputElement,
  valid: boolean
): void {
  const wrapper = field.closest<HTMLElement>(".ds-base-input__wrapper");
  if (!wrapper) return;
  const shown = visitorHolderShowsValid(
    field.value,
    valid,
    wrapper.classList.contains("ds-base-input__wrapper--focus")
  );
  wrapper.classList.toggle("ds-base-input__wrapper--valid", shown);
  const current = wrapper.querySelector<SVGSVGElement>(
    "[data-local-holder-valid-icon]"
  );
  if (!shown) {
    const slot = current?.parentElement;
    current?.remove();
    if (slot?.hasAttribute("data-local-holder-valid-slot")) slot.remove();
    return;
  }
  if (current) return;
  const template = field.ownerDocument.createElement("template");
  template.innerHTML = checkIcon;
  const icon = template.content.querySelector("svg");
  if (!icon) return;
  icon.setAttribute("class", "ds-base-input__check-icon");
  icon.setAttribute("data-v-aef2441b", "");
  icon.setAttribute("data-local-holder-valid-icon", "");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("width", "24");
  icon.setAttribute("height", "24");
  icon.style.cssText = "display:inline-block;min-width:24px;min-height:24px";
  let slot = wrapper.querySelector<HTMLElement>(
    ".ds-base-input__content-after"
  );
  if (!slot) {
    slot = field.ownerDocument.createElement("div");
    slot.className = "ds-base-input__content-after";
    slot.setAttribute("data-v-aef2441b", "");
    slot.setAttribute("data-local-holder-valid-slot", "");
    wrapper.append(slot);
  }
  slot.append(icon);
}
