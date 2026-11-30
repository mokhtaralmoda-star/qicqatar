import type { BoatProductControlContext } from "./boat";
import { installBoatChoiceShell } from "./boat-choice-shell";
import { boatMarinaPath } from "./boat-marina";
import { boatTypePath } from "./boat-type";
import { rememberBoatMaterialDisplay } from "./boat-type-display";
import { rememberBoatDetails } from "./boat-details-session";

export const BOAT_MATERIAL_ROUTE = "boat-yacht-insurance/boat-material";

export function boatMaterialPath(locale: "ar" | "en"): string {
  return `/${locale}/${BOAT_MATERIAL_ROUTE}`;
}

/** Only a nonpersonal display key survives the same-language material/type pair. */
export function installBoatMaterialControls(
  root: HTMLElement,
  context: BoatProductControlContext
): () => void {
  return installBoatChoiceShell(root, context, {
    productId: "boat-flow-material",
    marker: "material",
    backPath: boatMarinaPath(context.locale),
    onChoice: choice => {
      rememberBoatMaterialDisplay(
        context.locale,
        choice.getAttribute("data-local-material-choice") ?? ""
      );
      rememberBoatDetails(context.locale, {
        material: choice.nextElementSibling?.textContent?.trim() ?? "",
      });
      context.navigate(boatTypePath(context.locale));
    },
  });
}
