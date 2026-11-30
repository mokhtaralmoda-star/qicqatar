import type { BoatProductControlContext } from "./boat";
import { installBoatChoiceShell } from "./boat-choice-shell";
import {
  boatDetailNext,
  boatDetailPrevious,
  boatDetailStep,
} from "./boat-details-routes";
import { readBoatDetails, rememberBoatDetails } from "./boat-details-session";
import {
  installBoatNativeFields,
  type BoatNativeFieldKind,
} from "./boat-native-fields";
import {
  installBoatNativeChoices,
  type BoatNativeChoiceKind,
} from "./boat-native-choices";
import { installBoatPolicyDate } from "./boat-policy-date";
import { installBoatContact } from "./boat-contact";
import { installBoatPlanSelect } from "./boat-plan-select";
import { installBoatTplQuote } from "./boat-tpl-quote";

const fieldKinds: Partial<Record<string, BoatNativeFieldKind>> = {
  "boat-name": "name",
  "boat-registration": "registration",
  "boat-chassis": "chassis",
  "boat-capacity": "capacity",
  "boat-number-engines": "engines",
  "user-name": "full-name",
  "user-id": "qid",
};
const choiceKinds: Partial<Record<string, BoatNativeChoiceKind>> = {
  "boat-port": "port",
  "boat-engine": "engine",
  "plan-tpl-commercialtype": "usage",
};

/** One native owner per screen. Neither shell/help nor provider state is copied. */
export function installBoatDetailsControls(
  root: HTMLElement,
  context: BoatProductControlContext
): () => void {
  const main = root.matches('main[data-product-id="boat-flow-details"]')
    ? root
    : root.querySelector<HTMLElement>(
        'main[data-product-id="boat-flow-details"]'
      );
  const step = boatDetailStep(context.route);
  if (!main || !step || main.dataset.localBoatDetailRoute !== step)
    return () => {};
  const disposeShell = installBoatChoiceShell(root, context, {
    productId: "boat-flow-details",
    marker: "details",
    backPath: boatDetailPrevious(context.locale, step),
    onChoice: () => {},
  });
  const next = (): void => {
    const path = boatDetailNext(context.locale, step);
    if (path) context.navigate(path);
  };
  const values: Record<string, string> = { ...readBoatDetails(context.locale) };
  const valid = (fields: Record<string, string>): void => {
    rememberBoatDetails(context.locale, fields);
    next();
  };
  let disposeOwner: () => void = () => {};
  const fieldKind = fieldKinds[step];
  const choiceKind = choiceKinds[step];
  if (fieldKind) {
    disposeOwner = installBoatNativeFields(main, {
      locale: context.locale,
      kind: fieldKind,
      initialValues: values,
      onValid: valid,
    });
  } else if (choiceKind) {
    disposeOwner = installBoatNativeChoices(main, {
      locale: context.locale,
      kind: choiceKind,
      initialLabel: values[choiceKind],
      onChoice: choice => {
        rememberBoatDetails(context.locale, { [choiceKind]: choice.label });
        next();
      },
    });
  } else if (step === "user-startdate") {
    disposeOwner = installBoatPolicyDate(main, {
      locale: context.locale,
      initialDate: values.startDate,
      onValid: startDate => valid({ startDate }),
    });
  } else if (step === "user-email") {
    disposeOwner = installBoatContact(main, {
      locale: context.locale,
      initialValues: values,
      onValid: valid,
      onNotice: context.onNotice,
    });
  } else if (step === "plan-select") {
    disposeOwner = installBoatPlanSelect(main, {
      onTPL: next,
      // Same next page as third-party liability, as requested by the user.
      onComprehensive: next,
    });
  } else if (step === "tpl-quote") {
    disposeOwner = installBoatTplQuote(main, {
      locale: context.locale,
      values,
      onNotice: context.onNotice,
      navigate: context.navigate,
    });
  }
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    disposeOwner();
    Object.keys(values).forEach(key => delete values[key]);
    disposeShell();
  };
}
