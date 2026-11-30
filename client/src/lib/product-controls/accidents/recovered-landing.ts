export type RecoveredAccidentsLocale = "ar" | "en";
export type RecoveredAccidentsStep = "landing" | "landing-validation";

/**
 * Static contract recovered from the public accidents landing templates and
 * captures. It contains selectors and observed branch values only; it does not
 * represent a quote, customer, payment, or service response.
 */
export const RECOVERED_ACCIDENTS_LANDING_CONTROLS = Object.freeze({
  radioSelector: 'input[name="pab-form"]',
  radioValuesInSourceOrder: [
    "individual",
    "family",
    "worker",
    "family-worker",
  ] as const,
  ctaSelector: ".offer-pab__form button.form-pab__btn",
  observedNextChoices: ["individual", "family"] as const,
  unobservedChoices: ["worker", "family-worker"] as const,
  observedNextRoute: "personal-accident-insurance/user-name",
  emptyChoiceArabicCopy: "اختر تأمينك للمتابعة",
  englishEmptyChoiceCopy: "unknown",
  submission: "local-only; no quote or service request",
} as const);

export const RECOVERED_ACCIDENTS_SCREEN_FILES = Object.freeze({
  ar: {
    landing: {
      html: "client/src/lib/original-flows/accidents/recovered-ar-landing.html",
      css: "/qic-pages/recovered-accidents-ar-landing.css",
    },
    "landing-validation": {
      html: "client/src/lib/original-flows/accidents/recovered-ar-landing-validation.html",
      css: "/qic-pages/recovered-accidents-ar-landing-validation.css",
    },
  },
  en: {
    landing: {
      html: "client/src/lib/original-flows/accidents/recovered-en-landing.html",
      css: "/qic-pages/recovered-accidents-en-landing.css",
    },
  },
} as const);

export function recoveredAccidentsScreenFiles(
  locale: RecoveredAccidentsLocale,
  step: RecoveredAccidentsStep = "landing"
) {
  const localeFiles = RECOVERED_ACCIDENTS_SCREEN_FILES[locale];
  return (
    (localeFiles as Record<string, { html: string; css: string }>)[step] ??
    localeFiles.landing
  );
}
