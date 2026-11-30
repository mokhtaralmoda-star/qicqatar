import type { BoatProductControlContext } from "./boat";
import { installBoatChoiceShell } from "./boat-choice-shell";
import { boatMaterialPath } from "./boat-material";
import { rememberBoatDetails } from "./boat-details-session";

export const BOAT_MARINA_ROUTE = "boat-yacht-insurance/boat-marina";

export function boatMarinaPath(locale: "ar" | "en"): string {
  return `/${locale}/${BOAT_MARINA_ROUTE}`;
}

/** Every native marina chip continues locally, without carrying provider data. */
export function installBoatMarinaControls(
  root: HTMLElement,
  context: BoatProductControlContext
): () => void {
  return installBoatChoiceShell(root, context, {
    productId: "boat-flow-marina",
    marker: "marina",
    backPath: `/${context.locale}/boat-yacht-insurance`,
    onChoice: choice => {
      rememberBoatDetails(context.locale, {
        marina: choice.nextElementSibling?.textContent?.trim() ?? "",
      });
      context.navigate(boatMaterialPath(context.locale));
    },
  });
}
