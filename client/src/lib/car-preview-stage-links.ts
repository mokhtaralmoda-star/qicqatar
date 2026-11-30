import { captureForPath } from "./original-flow-pages";
import type { Locale } from "./local-pages";

const SOURCE_STAGE_ORDER = [
  "phone",
  "chassis-number",
  "more-details",
  "plans",
  "select-insurance-plan",
  "plate-number",
  "insured-info",
  "policy-date",
  "quote",
] as const;

/** A source-screen index for the local capture, not a submitted insurance journey. */
export function carPreviewStageLinks(locale: Locale) {
  return SOURCE_STAGE_ORDER.flatMap(stage => {
    const path = `/${locale}/car-insurance/flow/${stage}`;
    const capture = captureForPath(path);
    return capture?.productId === "car" && capture.locale === locale
      ? [{ path, title: capture.title, stage }]
      : [];
  });
}
