import type { VisitorNormalLocale } from "./visitor-normal-form";

/** The public landing selection passed to the local holder-info route. */
export type VisitorFlowHandoff = {
  locale: VisitorNormalLocale;
  startDateISO: string;
  durationCode: string;
  durationDays: number;
  nationalityCountryCode: string;
  nationalityName: string;
};

let visitorFlowHandoff: VisitorFlowHandoff | null = null;

function copyHandoff(value: VisitorFlowHandoff): VisitorFlowHandoff {
  return {
    locale: value.locale,
    startDateISO: value.startDateISO,
    durationCode: value.durationCode,
    durationDays: value.durationDays,
    nationalityCountryCode: value.nationalityCountryCode,
    nationalityName: value.nationalityName,
  };
}

/** Read the current in-memory handoff without exposing its stored object. */
export function getVisitorFlowHandoff(): VisitorFlowHandoff | null {
  return visitorFlowHandoff ? copyHandoff(visitorFlowHandoff) : null;
}

/** Replace the current in-memory handoff with the public landing selection. */
export function setVisitorFlowHandoff(value: VisitorFlowHandoff): void {
  visitorFlowHandoff = copyHandoff(value);
}

/** Clear the in-memory handoff, for example when the holder page leaves. */
export function clearVisitorFlowHandoff(): void {
  visitorFlowHandoff = null;
}

/** Read and clear the in-memory handoff in one operation. */
export function consumeVisitorFlowHandoff(
  locale?: VisitorNormalLocale
): VisitorFlowHandoff | null {
  const value = getVisitorFlowHandoff();
  clearVisitorFlowHandoff();
  return locale && value?.locale !== locale ? null : value;
}

/** Only the immediate same-language landing → holder transition may retain it. */
export function retainVisitorFlowHandoffForPath(path: string): void {
  if (
    visitorFlowHandoff &&
    path !== `/${visitorFlowHandoff.locale}/visitors/holder-info`
  )
    clearVisitorFlowHandoff();
}
