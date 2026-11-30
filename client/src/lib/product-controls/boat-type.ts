import type { BoatProductControlContext } from "./boat";
import { installBoatChoiceShell } from "./boat-choice-shell";
import { boatMaterialPath } from "./boat-material";
import { boatTypeDisplay } from "./boat-type-display";
import { boatSpeedPath } from "./boat-speed";
import { rememberBoatDetails } from "./boat-details-session";

export const BOAT_TYPE_ROUTE = "boat-yacht-insurance/boat-type";
export function boatTypePath(locale: "ar" | "en"): string {
  return `/${locale}/${BOAT_TYPE_ROUTE}`;
}

/** Native display only: no material/vessel provider IDs, requests or quote state. */
export function installBoatTypeControls(
  root: HTMLElement,
  context: BoatProductControlContext
): () => void {
  const selector = 'main[data-product-id="boat-flow-type"]';
  const main = root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
  if (!main) return () => {};
  const initialMarkup = main.innerHTML;
  const previousReference = main.getAttribute("data-local-type-reference");
  const display = boatTypeDisplay(context.locale);
  main.setAttribute("data-local-type-reference", display.reference);
  const allowed = new Set(display.labels);
  const chips = Array.from(
    main.querySelectorAll<HTMLElement>(".radio_group > .form_radio_btn")
  );
  let index = 0;
  chips.forEach(chip => {
    const label = chip.querySelector("label");
    const input = chip.querySelector<HTMLInputElement>(
      "input[data-local-type-choice]"
    );
    if (!label || !input || !allowed.has(label.textContent?.trim() ?? "")) {
      chip.remove();
      return;
    }
    const dataTest = `boat-type-chip-${index}`;
    chip.setAttribute("data-test", dataTest);
    input.setAttribute("data-test", `${dataTest}-input`);
    input.setAttribute("data-local-type-choice", String(index));
    label.setAttribute("data-test", `${dataTest}-label`);
    index += 1;
  });
  const disposeShell = installBoatChoiceShell(root, context, {
    productId: "boat-flow-type",
    marker: "type",
    backPath: boatMaterialPath(context.locale),
    onChoice: choice => {
      rememberBoatDetails(context.locale, {
        type: choice.nextElementSibling?.textContent?.trim() ?? "",
      });
      context.navigate(boatSpeedPath(context.locale));
    },
  });
  if (display.reference === "unavailable")
    context.onNotice(
      context.locale === "ar"
        ? "قائمة أنواع المركب الخاصة بهذا الهيكل غير متاحة في المرجع المنقول؛ لم نستبدلها بخيارات مخمّنة. يمكنك الرجوع لاختيار الألياف الزجاجية المطابقة للصورة. لم يُرسل طلب أو رقم هاتف."
        : "The vessel-type list for this hull material is not available in the transferred reference; no guessed options were substituted. You can go back to the Fiber Glass screenshot reference. No request or phone number was sent."
    );
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    disposeShell();
    main.innerHTML = initialMarkup;
    if (previousReference === null)
      main.removeAttribute("data-local-type-reference");
    else main.setAttribute("data-local-type-reference", previousReference);
  };
}
