export type ServiceLocale = "ar" | "en";

export type LocalizedCopy = Record<ServiceLocale, string>;

export type ServiceSourceLink = {
  id: string;
  label: LocalizedCopy;
  href: string;
};

export const motorPhoneEntry = {
  sourceUrl: {
    ar: "https://qic.online/ar/car-insurance/flow/phone",
    en: "https://qic.online/en/car-insurance/flow/phone",
  } satisfies Record<ServiceLocale, string>,
  staticBuildUrl:
    "https://static.qic.online/apps/motor-qatar-car/b8c06208/assets/",
  localCapture: {
    ar: "reference/flow-captures/car/car/02-ar-phone-gate.html",
    en: "reference/flow-captures/car/car/04-en-phone-gate.html",
  } satisfies Record<ServiceLocale, string>,
  labels: {
    title: { ar: "رقم الجوال", en: "Mobile number" },
    continue: { ar: "متابعة", en: "Continue" },
    reminder: {
      ar: "جميع البيانات التي نجمعها محمية وتستعمل فقط لتحسين تجربتك",
      en: "All data we collect is protected. We only use it to improve your user experience",
    },
    recaptcha: {
      ar: "هذا الموقع محمي بواسطة reCAPTCHA",
      en: "This site is protected by reCAPTCHA",
    },
    help: { ar: "هل تحتاج مساعدة؟ اتصل بنا", en: "Need help? Contact us" },
  } satisfies Record<
    "title" | "continue" | "reminder" | "recaptcha" | "help",
    LocalizedCopy
  >,
} as const;

export const serviceSourceLinks: {
  claims: ServiceSourceLink[];
  account: ServiceSourceLink;
} = {
  claims: [
    {
      id: "motor",
      label: { ar: "مطالبات حوادث السيارات", en: "Motor claims" },
      href: "https://qic.online/{locale}/claims/motor",
    },
    {
      id: "travel",
      label: { ar: "مطالبات حوادث السفر", en: "Travel claims" },
      href: "https://qic.online/{locale}/insurance-claim/travel",
    },
    {
      id: "home",
      label: { ar: "مطالبات حوادث المنزل", en: "Home claims" },
      href: "https://qic.online/{locale}/claims/home-claim",
    },
    {
      id: "boat",
      label: { ar: "مطالبات حوادث القوارب", en: "Boat & yacht claims" },
      href: "https://qic.online/{locale}/claims/boat-claim",
    },
    {
      id: "accidents",
      label: { ar: "مطالبات الحوادث الشخصية", en: "Personal accident claims" },
      href: "https://qic.online/{locale}/claims/pab-claim",
    },
    {
      id: "track",
      label: { ar: "تتبع مطالبة", en: "Track a claim" },
      href: "https://qic.online/{locale}/claims/track",
    },
  ],
  account: {
    id: "customers",
    label: { ar: "العملاء", en: "Customers" },
    href: "https://qic.online/{locale}/account/login",
  },
};

export function localizedSourceHref(
  href: string,
  locale: ServiceLocale
): string {
  return href.replace("{locale}", locale);
}

export function claimSourceForRoute(
  route: string,
  locale: ServiceLocale
): ServiceSourceLink | undefined {
  const match = route.match(
    /^(?:claims\/(motor|home-claim|boat-claim|pab-claim|track)|insurance-claim\/travel)$/
  );
  if (!match) return undefined;
  const id =
    match[1] === "home-claim"
      ? "home"
      : match[1] === "boat-claim"
        ? "boat"
        : match[1] === "pab-claim"
          ? "accidents"
          : (match[1] ?? "travel");
  return serviceSourceLinks.claims.find(link => link.id === id);
}

export const serviceEvidence = {
  claims: "client/src/lib/reference/snapshot-actions.json",
  account: "client/src/lib/reference/snapshot-actions.json",
  renewal: "reference/motor-public/notes.md",
} as const;
