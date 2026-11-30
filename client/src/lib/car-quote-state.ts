export type CarPlanKind = "tpl" | "tpl-plus" | "comprehensive";

export type CarQuoteState = {
  /** Index of the chosen option in the source vehicle-type dropdown (same in ar/en). */
  vehicleTypeIndex: number | null;
  /** Insured value typed in the car-value dialog (public number, RAM only). */
  carValue: number | null;
  plan: CarPlanKind | null;
  deductible: number | null;
  installments: boolean;
  tplNotCoveredShown: boolean;
  /**
   * QID (11 digits) or company number (8 digits) typed on more-details. RAM only,
   * never stored or sent; used to prefill the disabled id field on insured-info
   * and to choose the individual or company branch, like the source.
   */
  qid: string | null;
  /**
   * Values the visitor typed on earlier steps, kept only for the quote summary
   * (RAM only, never stored or sent), like the source quote page.
   */
  dob: string | null;
  phone: string | null;
  plate: string | null;
  vin: string | null;
  email: string | null;
  fullName: string | null;
  gender: string | null;
  /** Policy start date as YYYY-MM-DD (from the policy-date step). */
  startDate: string | null;
};

function empty(): CarQuoteState {
  return {
    vehicleTypeIndex: null,
    carValue: null,
    plan: null,
    deductible: null,
    installments: false,
    tplNotCoveredShown: false,
    qid: null,
    dob: null,
    phone: null,
    plate: null,
    vin: null,
    email: null,
    fullName: null,
    gender: null,
    startDate: null,
  };
}

let state = empty();

/** Read the local quote choices; nothing here is stored or sent anywhere. */
export function getCarQuoteState(): CarQuoteState {
  return { ...state };
}

export function patchCarQuoteState(patch: Partial<CarQuoteState>): void {
  state = { ...state, ...patch };
}

export function clearCarQuoteState(): void {
  state = empty();
}
