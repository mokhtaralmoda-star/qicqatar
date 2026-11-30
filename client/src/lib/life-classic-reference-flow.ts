export type LifeClassicReferencePlan = "plus" | "classic";
export type LifeClassicReferenceLimit = "basic" | "plus" | "ideal" | "full";

const selection: {
  plan: LifeClassicReferencePlan;
  limit: LifeClassicReferenceLimit;
} = {
  plan: "plus",
  limit: "plus",
};

/** Only public UI choices in module memory. Never a lead, quote or personal record. */
export function lifeClassicReferenceSelection(): Readonly<typeof selection> {
  return { ...selection };
}

export function chooseLifeClassicReferencePlan(
  plan: LifeClassicReferencePlan
): void {
  if (plan !== "plus" && plan !== "classic") return;
  if (selection.plan !== plan) selection.limit = "plus";
  selection.plan = plan;
}

export function chooseLifeClassicReferenceLimit(
  limit: LifeClassicReferenceLimit
): void {
  if (!["basic", "plus", "ideal", "full"].includes(limit)) return;
  selection.limit = limit;
}

export function isLifeClassicFlowLimitsRoute(route: string): boolean {
  return (
    route
      .split(/[?#]/, 1)[0]
      .replace(/^\/+|\/+$/g, "")
      .replace(/^(ar|en)\//, "") === "life-classic/flow/limits"
  );
}

export function lifeClassicLimitsPreviewPath(locale: "ar" | "en"): string {
  return `/${locale}/life-classic/flow/limits`;
}

export function isLifeClassicPersonalDetailsRoute(route: string): boolean {
  return (
    route
      .split(/[?#]/, 1)[0]
      .replace(/^\/+|\/+$/g, "")
      .replace(/^(ar|en)\//, "") === "life-classic/flow/personal-details"
  );
}

export function lifeClassicPersonalDetailsPreviewPath(
  locale: "ar" | "en"
): string {
  return `/${locale}/life-classic/flow/personal-details`;
}

export function isLifeClassicWorkInfoRoute(route: string): boolean {
  return (
    route
      .split(/[?#]/, 1)[0]
      .replace(/^\/+|\/+$/g, "")
      .replace(/^(ar|en)\//, "") === "life-classic/flow/work-info"
  );
}

export function lifeClassicWorkInfoPreviewPath(locale: "ar" | "en"): string {
  return `/${locale}/life-classic/flow/work-info`;
}

export function isLifeClassicKycInfoRoute(route: string): boolean {
  return (
    route
      .split(/[?#]/, 1)[0]
      .replace(/^\/+|\/+$/g, "")
      .replace(/^(ar|en)\//, "") === "life-classic/flow/kyc-info"
  );
}

export function lifeClassicKycInfoPreviewPath(locale: "ar" | "en"): string {
  return `/${locale}/life-classic/flow/kyc-info`;
}

export function isLifeClassicBeneficiaryInfoRoute(route: string): boolean {
  return (
    route
      .split(/[?#]/, 1)[0]
      .replace(/^\/+|\/+$/g, "")
      .replace(/^(ar|en)\//, "") === "life-classic/flow/beneficiary-info"
  );
}

export function lifeClassicBeneficiaryInfoPreviewPath(
  locale: "ar" | "en"
): string {
  return `/${locale}/life-classic/flow/beneficiary-info`;
}

export function isLifeClassicCheckOutRoute(route: string): boolean {
  return (
    route
      .split(/[?#]/, 1)[0]
      .replace(/^\/+|\/+$/g, "")
      .replace(/^(ar|en)\//, "") === "life-classic/flow/check-out"
  );
}

export function lifeClassicCheckOutPreviewPath(locale: "ar" | "en"): string {
  return `/${locale}/life-classic/flow/check-out`;
}
