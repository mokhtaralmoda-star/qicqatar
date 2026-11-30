import { personalPolicyPeriodLabel } from "./life-classic-personal-reference";

export type WorkInfoLocale = "ar" | "en";

/** Independent supplied WorkInfo screenshot, never a quote or selected-limit rate. */
export const WORK_INFO_REFERENCE_TOTAL = 3523;

/** This reference does not carry a policy date or personal field from another page. */
export function workInfoReferencePeriod(locale: WorkInfoLocale): string {
  return personalPolicyPeriodLabel(new Date(2026, 10, 30), locale);
}

export function workInfoReferenceTotalLabel(): string {
  return WORK_INFO_REFERENCE_TOTAL.toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
