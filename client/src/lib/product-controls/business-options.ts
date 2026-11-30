export type BusinessTypeOption = {
  value: string;
  ar: string;
  en: string;
};

/** The nine options published by OfferBusinessShield, in source order. */
export const BUSINESS_TYPE_OPTIONS: readonly BusinessTypeOption[] = [
  { value: "shops", ar: "المتاجر", en: "Shops" },
  { value: "restaurants", ar: "المطاعم", en: "Restaurants" },
  { value: "offices", ar: "المكاتب", en: "Offices" },
  { value: "contractors", ar: "المقاولات", en: "Contractors" },
  { value: "schools", ar: "المدارس", en: "Schools" },
  { value: "garages", ar: "الكراجات", en: "Garages" },
  { value: "saloons", ar: "الصالونات", en: "Saloons" },
  { value: "gyms", ar: "الصالات الرياضية", en: "Gyms" },
  { value: "clinics", ar: "العيادات", en: "Clinics" },
];
