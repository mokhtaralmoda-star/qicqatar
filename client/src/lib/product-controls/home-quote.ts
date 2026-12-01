import { sendData } from "../store";
import type { ProductControlContext as FullContext } from "./types";
import { qatarPhoneDigits } from "../local-phone";
import {
  HOME_ABOUT_PROPERTY_ROUTE,
  HOME_PROPERTY_ROOT_SELECTOR,
  HOME_TENANT_COVERAGE_ROUTE,
  HOME_TENANT_QUOTE_ROUTE,
  formatHomePolicyDate,
  homePropertyStoreSnapshot,
  homeValidUntil,
} from "./home-property";
import {
  HOME_ACCIDENTAL_CODE,
  HOME_ITEMS_CODE,
  formatHomeAmount,
  homeCoverageCalendarHtml,
  homeCoverageIcon,
  homeCoveragePricing,
  homeCoverageShared,
  homeCoverageStateSnapshot,
  homeWorkerDateBounds,
  parseHomeTypedDate,
  sanitizeHomeWorkerName,
  type HomeCoveragePricing,
  type HomeCoverageState,
  type HomeCoverageType,
} from "./home-coverage";
import { installHomePhoneInput, type HomePhoneInput } from "./home-phone-input";
import { installHomeQuotePayment } from "./home-quote-payment";

type ProductControlContext = Omit<FullContext, "productId">;
type Locale = "ar" | "en";
type Cleanup = () => void;

/**
 * Local controls for the captured QIC tenant "Quote" step
 * (`/{locale}/home-insurance/quote`, source YourQuote).
 *
 * Mirrors the source page: the "Your coverage" accordion built from
 * `getCoverageListWithAddons`, the policyholder and property cards, the
 * sidebar totals and the UserDetails modal (masks, calendars, gender cards,
 * Qatar phone, email, consent and vuelidate-style errors). Every value lives
 * in module RAM only: nothing is stored, no URL is changed and no request is
 * sent. A valid save reveals the source-shaped payment panel; payment clicks
 * only show a local-preview notice, with no wallet SDK or payment transport.
 */

export const HOME_QUOTE_ROUTE = HOME_TENANT_QUOTE_ROUTE;

const {
  S,
  CAPTURED_COST,
  GUESTS_LIMIT,
  INPUT_ICON_DEFAULT,
  INPUT_ICON_HOVER,
  button,
  costNumber,
  escapeHtml,
  parseFragment,
  resolvedPabSelfLimit,
  texts: coverageTexts,
} = homeCoverageShared;

/* Source scopes. */
const ACC = "data-v-818754db";
const FORM = "data-v-650d5652";
const PHONE = "data-v-e8a7f91f";
const CHECKBOX = "data-v-ebad6025";
const CELL = "data-v-af5179a0";
const DETAILS = "data-v-ae9f68b7";

/** Source `tenant.coverage.liability.limit.*`. */
const LIABILITY_LIMIT: Record<HomeCoverageType, number> = {
  basic: 35e4,
  premium: 5e5,
  premium_plus: 1e6,
};
const DOMESTIC_DEFAULT = 5e4;
const INJURY_DEFAULT = 5e4;
const EMAIL_RE = /[A-Za-z0-9_\-.]+@[A-Za-z0-9_\-.]+\.[A-Za-z]{2,4}/;
const QA_FLAG =
  "https://webcdn.static.qic.online/qic-connect/assets/images/flags/Country=qa.svg";
const PHONE_ICON =
  '<path d="M9.36556 10.6821C10.302 12.3288 11.6712 13.698 13.3179 14.6344L14.2024 13.3961C14.4965 12.9845 15.0516 12.8573 15.4956 13.0998C16.9024 13.8683 18.4571 14.3353 20.0789 14.4637C20.599 14.5049 21 14.9389 21 15.4606V19.9234C21 20.4361 20.6122 20.8657 20.1022 20.9181C19.5723 20.9726 19.0377 21 18.5 21C9.93959 21 3 14.0604 3 5.5C3 4.96227 3.02742 4.42771 3.08189 3.89776C3.1343 3.38775 3.56394 3 4.07665 3H8.53942C9.0611 3 9.49513 3.40104 9.5363 3.92109C9.66467 5.54288 10.1317 7.09764 10.9002 8.50444C11.1427 8.9484 11.0155 9.50354 10.6039 9.79757L9.36556 10.6821ZM6.84425 10.0252L8.7442 8.66809C8.20547 7.50514 7.83628 6.27183 7.64727 5H5.00907C5.00303 5.16632 5 5.333 5 5.5C5 12.9558 11.0442 19 18.5 19C18.667 19 18.8337 18.997 19 18.9909V16.3527C17.7282 16.1637 16.4949 15.7945 15.3319 15.2558L13.9748 17.1558C13.4258 16.9425 12.8956 16.6915 12.3874 16.4061L12.3293 16.373C10.3697 15.2587 8.74134 13.6303 7.627 11.6707L7.59394 11.6126C7.30849 11.1044 7.05754 10.5742 6.84425 10.0252Z" fill="var(--colorTxtSrfTertiary)"></path>';

/* ------------------------------------------------------------------ */
/* Texts                                                               */
/* ------------------------------------------------------------------ */

const TEXT = {
  ar: {
    base: [
      [
        "تغطية الأغراض المستأجرة",
        "يحميك من المسؤولية المالية في حالة تلف ممتلكات المالك",
      ],
      [
        "ضرر الممتلكات",
        "يغطي الممتلكات الشخصية في منزلك، مثل المجوهرات والأجهزة الإلكترونية والمقتنيات",
      ],
      ["إصابة حامل الوثيقة", "دفعة لمرة واحدة في حالة الإصابة أو فقدان الحياة"],
      [
        "الإقامة المؤقتة",
        "إذا كان منزلك غير صالح للسكن، فسنتكفل جزئياً بتكاليف إقامتك في مكان آخر",
      ],
      ["ممتلكات الضيوف", "يحمي أغراض الضيوف مثل الهواتف والأجهزة الأخرى"],
    ] as Array<[string, string]>,
    domesticDesc:
      "دفعة لمرة واحدة في حالة تعرض العامل لإصابة خطيرة أو فقدان حياته",
    pvTitle: "العنف السياسي",
    pvDesc: "يغطي الأضرار الناجمة عن الحرب والإرهاب وأعمال الشغب.",
    cyberTitle: "التغطية السيبرانية",
    cyberDesc:
      "يحميك من عمليات الاحتيال في الشراء عبر الإنترنت، وسرقة الهوية وسرقة الأموال والتصيد الاحتيالي وغيرها من التهديدات الإلكترونية",
    addons: "الإضافات",
    empty: "—",
    male: "ذكر",
    female: "أنثى",
    modalTitle: "معلومات صاحب الوثيقة",
    firstName: "الاسم الشخصي",
    familyName: "اسم العائلة",
    qid: "رقم البطاقة القطرية",
    qidExpiry: "تاريخ صلاحية البطاقة القطرية",
    dob: "تاريخ الميلاد",
    contacts: "بيانات التواصل",
    email: "البريد الإلكتروني",
    agree:
      "أوافق على تلقي المعلومات والتحديثات حول المنتجات والخدمات، والعروض الترويجية، والمزايا والمكافآت الجديدة",
    save: "حفظ",
    fill: "املأ الخانة",
    digits11: "يجب أن يتكون من 11 رقم",
    starts23: "يجب أن يبدأ بالرقم 2 أو 3",
    gender: "يرجى تحديد الجنس",
    emailFormat: "صيغة غير صالحة",
  },
  en: {
    base: [
      [
        "Damage to rented items",
        "Protects you from financial responsibility if the landlord’s property is damaged",
      ],
      [
        "Damage to your items",
        "Covers personal belongings you keep at home, such as jewelry, electronics, and collections",
      ],
      [
        "Policyholder injury",
        "A one-time payment in case of an injury or loss of life",
      ],
      [
        "Temporary stay",
        "If your home is unlivable, we’ll partially cover a stay elsewhere",
      ],
      [
        "Guests’ belongings",
        "Protects visitors’ items, like phones and other devices",
      ],
    ] as Array<[string, string]>,
    domesticDesc:
      "A one-time payment in case of a worker’s serious injury or loss of life",
    pvTitle: "Political violence",
    pvDesc: "Covers damage caused by war, terrorism, and riots.",
    cyberTitle: "Cyber security",
    cyberDesc:
      "Protects you against online purchase scam, identity theft, stolen funds, phishing, and other cyber threats",
    addons: "Add-ons",
    empty: "—",
    male: "Male",
    female: "Female",
    modalTitle: "Policyholder details",
    firstName: "First name",
    familyName: "Family name",
    qid: "QID number",
    qidExpiry: "QID expiry date",
    dob: "Date of birth",
    contacts: "Contact details",
    email: "Email",
    agree:
      "I agree to receive information and updates about new products, services, promotions, benefits, and rewards",
    save: "Save",
    fill: "Fill in the field",
    digits11: "It has to consist of 11 digits",
    starts23: "It has to start with 2 or 3",
    gender: "Choose gender",
    emailFormat: "Invalid format",
  },
};

/* ------------------------------------------------------------------ */
/* RAM policyholder                                                    */
/* ------------------------------------------------------------------ */

export type HomeGender = "" | "1" | "0";
export type HomePolicyholder = {
  first: string;
  family: string;
  qid: string;
  expiry: Date | null;
  dob: Date | null;
  gender: HomeGender;
  /** Masked value as shown by the phone input, e.g. "+974 7059 8959". */
  phone: string;
  email: string;
  agree: boolean;
};
export type HomeQuoteField =
  | "first"
  | "family"
  | "qid"
  | "expiry"
  | "dob"
  | "gender"
  | "phone"
  | "email";

let policyholder: HomePolicyholder | null = null;

export function emptyHomePolicyholder(): HomePolicyholder {
  return {
    first: "",
    family: "",
    qid: "",
    expiry: null,
    dob: null,
    gender: "",
    phone: "",
    email: "",
    agree: false,
  };
}
export function homePolicyholderSnapshot(): Readonly<HomePolicyholder> | null {
  return policyholder ? { ...policyholder } : null;
}
export function resetHomeQuoteState(): void {
  policyholder = null;
}

/** Source `Uc()` rules, in display order. Empty fields only get "fill". */
export function homePolicyholderErrors(
  locale: Locale,
  form: HomePolicyholder
): Partial<Record<HomeQuoteField, string[]>> {
  const t = TEXT[locale];
  const errors: Partial<Record<HomeQuoteField, string[]>> = {};
  if (!form.first) errors.first = [t.fill];
  if (!form.family) errors.family = [t.fill];
  if (!form.qid) errors.qid = [t.fill];
  else {
    const list: string[] = [];
    if (form.qid.length < 11) list.push(t.digits11);
    if (!/^(2|3).*$/.test(form.qid)) list.push(t.starts23);
    if (list.length) errors.qid = list;
  }
  if (!form.expiry) errors.expiry = [t.fill];
  if (!form.dob) errors.dob = [t.fill];
  if (!form.gender) errors.gender = [t.gender];
  const digits = qatarPhoneDigits(form.phone);
  if (!digits) errors.phone = [t.fill];
  else if (digits.length < 8) errors.phone = [t.digits11];
  if (!form.email) errors.email = [t.fill];
  else if (!EMAIL_RE.test(form.email)) errors.email = [t.emailFormat];
  return errors;
}

/* ------------------------------------------------------------------ */
/* Coverage list (source getCoverageListWithAddons)                    */
/* ------------------------------------------------------------------ */

export type HomeQuoteCoverageItem = {
  id: string;
  title: string;
  description: string;
  badge: string;
  secondaryBadge?: string;
};

export function homeQuoteCoverageItems(
  locale: Locale,
  cost: number,
  state: Readonly<HomeCoverageState>,
  pricing: HomeCoveragePricing = homeCoveragePricing(cost, state)
): HomeQuoteCoverageItem[] {
  const t = TEXT[locale];
  const ct = coverageTexts(locale);
  const amount = (value: number) => ct.coverageBadge(formatHomeAmount(value));
  const type = state.coverageType;
  const baseBadges = [
    LIABILITY_LIMIT[type],
    cost,
    resolvedPabSelfLimit(state as HomeCoverageState),
    Math.round(cost * 0.2),
    GUESTS_LIMIT[type],
  ];
  const ids = [
    "tenant_liability",
    "tenant_home_contents",
    "tenant_policyholder",
    "tenant_alt_accomodation",
    "tenant_guests",
  ];
  const items: HomeQuoteCoverageItem[] = t.base.map(
    ([title, description], index) => ({
      id: ids[index],
      title,
      description,
      badge: amount(baseBadges[index]),
    })
  );
  const countItems = (code: string) =>
    state.items.filter(item => item.code === code).length;
  const itemsBadge = (count: number) =>
    count === 1 ? ct.oneItem : ct.items(count);
  if (state.withSpouse)
    items.push({
      id: "spouse-injury",
      title: ct.spouseTitle,
      description: ct.spouseDesc,
      badge: amount(state.spouseLimit ?? INJURY_DEFAULT),
    });
  if (state.withChildren) {
    const count = state.countChildren ?? 1;
    items.push({
      id: "child-injury",
      title: ct.childTitle,
      description: ct.childDesc,
      badge: amount(state.childrenLimit ?? INJURY_DEFAULT),
      secondaryBadge: count === 1 ? ct.oneChild : ct.children(count),
    });
  }
  if (state.withDomestic) {
    const count = state.countWorkers ?? 1;
    items.push({
      id: "domestic-staff-injury",
      title: ct.domesticTitle,
      description: t.domesticDesc,
      badge: amount(state.domesticLimit || DOMESTIC_DEFAULT),
      secondaryBadge: count === 1 ? ct.oneWorker : ct.workers(count),
    });
  }
  if (state.withAccidental)
    items.push({
      id: "accidental-damage",
      title: ct.accidentalTitle,
      description: ct.accidentalDesc,
      badge: amount(pricing.accidentalDamage.coverageSum),
      secondaryBadge: itemsBadge(countItems(HOME_ACCIDENTAL_CODE)),
    });
  if (state.withItems && pricing.itemsYouCarry.visible)
    items.push({
      id: "items-you-carry",
      title: ct.itemsTitle,
      description: ct.itemsDesc,
      badge: amount(pricing.itemsYouCarry.coverageSum),
      secondaryBadge: itemsBadge(countItems(HOME_ITEMS_CODE)),
    });
  if (state.withPoliticalViolence)
    items.push({
      id: "political-violence",
      title: t.pvTitle,
      description: t.pvDesc,
      badge: amount(pricing.politicalViolence.coverageSum),
    });
  if (state.withCyber)
    items.push({
      id: "cyber-security",
      title: t.cyberTitle,
      description: t.cyberDesc,
      badge: amount(pricing.cyberSecurity.coverageSum),
    });
  return items;
}

function neutralBadge(text: string): string {
  return `<div ${S.badge}="" ${ACC}="" class="ds-base-badge ds-base-badge--neutral ds-base-badge--medium ds-base-badge--rounded"><!----><!----><span ${S.badge}="" class="text-small-medium ds-base-badge__text">${escapeHtml(text)}</span><!----></div>`;
}

export function homeQuoteAccordionItemHtml(
  item: HomeQuoteCoverageItem,
  open: boolean
): string {
  const icon = homeCoverageIcon(
    "chevron-down",
    24,
    "var(--colorIcnSrfTertiary)",
    {
      scope: ACC,
      cls: `what-covered-accordion__icon${open ? " what-covered-accordion__icon--rotated" : ""}`,
    }
  );
  return (
    `<li ${ACC}="" class="what-covered-accordion__item${open ? " what-covered-accordion__item--open" : ""}">` +
    `<button ${ACC}="" class="what-covered-accordion__button" data-test="coverage-toggle"><span ${ACC}="" class="what-covered-accordion__title text-medium">${escapeHtml(item.title)}</span>${icon}</button>` +
    `<div ${ACC}="" class="what-covered-accordion__content" style="${open ? "" : "display: none;"}"><p ${ACC}="" class="text-small-regular annotation">${escapeHtml(item.description)}</p>` +
    `<div ${ACC}="" class="ds-wrapper what-covered-accordion__badges" style="flex-direction: column; gap: var(--spacing-3); display: flex;">${neutralBadge(item.badge)}${item.secondaryBadge ? neutralBadge(item.secondaryBadge) : "<!---->"}</div></div></li>`
  );
}

/* ------------------------------------------------------------------ */
/* UserDetails modal markup                                            */
/* ------------------------------------------------------------------ */

function errorsHtml(scope: string, messages: string[]): string {
  return (
    `<ul ${S.errors}="" ${scope}="" class="ds-errors-list text-small-regular">` +
    messages
      .map(
        message =>
          `<li ${S.errors}="" class="ds-errors-list__item" data-test="ErrorsListItem">${escapeHtml(message)}</li>`
      )
      .join("") +
    "</ul>"
  );
}
function wrapperClass(error: boolean, focus = false): string {
  return (
    "ds-base-input__wrapper ds-base-input__wrapper--loading-overlay" +
    (focus ? " ds-base-input__wrapper--focus" : "") +
    (error ? " ds-base-input__wrapper--error" : "")
  );
}
function labelHtml(label: string, error: boolean): string {
  return `<label ${S.input}="" class="ds-base-input__label text-medium${error ? " ds-base-input__label--error" : ""}">${label}<!----></label>`;
}
function textFieldHtml(o: {
  label: string;
  dataTest: string;
  value: string;
  errors?: string[];
  maxlength?: number;
  fieldClass?: string;
}): string {
  const error = !!o.errors?.length;
  const fieldClass =
    o.fieldClass ??
    "ds-base-input__field ds-base-input__field--default text-medium";
  return (
    `<div ${FORM}="" class="form-el"><div ${S.input}="" ${FORM}="" class="ds-base-input" style="--v0a5c99de: auto;"><div ${S.input}="" class="${wrapperClass(error)}"><!----><!----><div ${S.input}="" class="ds-base-input__inner">${labelHtml(o.label, error)}` +
    `<div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner"><div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll">` +
    `<input ${S.input}="" class="${fieldClass}" type="text" inputmode="text" autocomplete="off" placeholder=" " data-test="${o.dataTest}"${o.maxlength ? ` maxlength="${o.maxlength}"` : ""} data-testid="input-qc" value="${escapeHtml(o.value)}">` +
    `<!----></div></div></div><!----><!----></div>${error ? errorsHtml(S.input, o.errors!) : "<!---->"}</div></div>`
  );
}
function calendarFieldHtml(o: {
  locale: Locale;
  label: string;
  dataTest: string;
  value: string;
  errors?: string[];
}): string {
  const rtl = o.locale === "ar";
  const error = !!o.errors?.length;
  return (
    `<div ${FORM}="" class="form-el"><!----><!----><!---->` +
    `<div ${S.calendar}="" class="ds-base-calendar${rtl ? " ds-base-calendar--rtl" : ""}" dir="${rtl ? "rtl" : "ltr"}" data-test="${o.dataTest}" style="--calendar-width: 448px;"><div ${S.calendar}="" class="dp__main dp__theme_light" data-datepicker-instance=""><div>` +
    `<div ${S.input}="" class="ds-base-input" style="--v0a5c99de: auto;"><div ${S.input}="" class="${wrapperClass(error)}"><!----><!----><div ${S.input}="" class="ds-base-input__inner">${labelHtml(o.label, error)}` +
    `<div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner"><div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll">` +
    `<input ${S.input}="" class="ds-base-input__field ds-base-input__field--default text-medium ds-base-input__field--is-ltr" type="text" inputmode="numeric" autocomplete="off" placeholder=" " template-props="[object Object]" slot-name="input-content-before" data-testid="input-qc" value="${escapeHtml(o.value)}">` +
    `<!----></div></div></div><div ${S.input}="" class="ds-base-input__content-after"><!----><!---->${homeCoverageIcon("calendar", 24, INPUT_ICON_DEFAULT)}</div><!----></div>` +
    `${error ? errorsHtml(S.input, o.errors!) : "<!---->"}</div><!----></div></div></div></div>`
  );
}
function radioHtml(o: {
  dataTest: string;
  value: "1" | "0";
  text: string;
  checked: boolean;
  error: boolean;
}): string {
  const cls =
    "ds-base-radio-button ds-base-radio-button--card" +
    (o.checked ? " ds-base-radio-button--checked" : "") +
    (o.error ? " ds-base-radio-button--error" : "");
  return (
    `<label ${FORM}="" class="${cls}" name="gender" data-test="${o.dataTest}"><!---->` +
    `<input class="ds-base-radio-button__input" type="radio" name="gender" data-test="${o.dataTest}" tabindex="-1" value="${o.value}"${o.checked ? ' checked=""' : ""}>` +
    `<span class="ds-base-radio-button__checkmark"></span><span class="ds-base-radio-button__content text-regular"><!----><span ${FORM}="" class="text-medium">${o.text}</span></span></label>`
  );
}
function checkmarkHtml(checked: boolean): string {
  if (!checked) return "<!---->";
  return homeCoverageIcon("check", 16, "#FDFDFF", { scope: CHECKBOX }).replace(
    ' height="16"',
    ' height="16" class=""'
  );
}
function phoneFieldHtml(errors?: string[]): string {
  const error = !!errors?.length;
  const letters = "+974 0000 0000"
    .split("")
    .map(
      (char, index) =>
        `<span ${S.input}="" class="ds-base-input__input-placeholder-letter ds-base-phone-input__code-4${index < 5 ? " ds-base-input__input-placeholder-letter--hidden" : ""}">${char}</span>`
    )
    .join("");
  return (
    `<div ${FORM}="" class="form-el"><div ${PHONE}="" ${FORM}="" class="ds-base-phone-input${error ? " ds-base-phone-input--error" : ""}" data-test="phone-input">` +
    `<div ${S.input}="" ${PHONE}="" class="ds-base-input" style="--v0a5c99de: auto;"><div ${S.input}="" class="${wrapperClass(error)}"><!---->` +
    `<div ${S.input}="" class="ds-base-input__content-before"><div class="ds-country-select ds-country-select--disabled ds-base-phone-input__country-select${error ? " ds-base-phone-input__country-select--error" : ""}"><span class="ds-country-select__flag"><div class="ds-country-flag"><div class="ds-country-flag__border"></div><img class="ds-country-flag__icon" src="${QA_FLAG}"></div></span><!----></div></div>` +
    `<div ${S.input}="" class="ds-base-input__inner"><!----><div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner"><div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll">` +
    `<input ${S.input}="" class="ds-base-input__field ds-base-input__field--default text-medium ds-base-input__field--only-placeholder ds-base-input__field--is-ltr" type="text" inputmode="numeric" autocomplete="off" placeholder=" " data-testid="input-qc" value="+974 ">` +
    `<div ${S.input}="" class="ds-base-input__input-placeholder text-medium">${letters}</div></div></div></div><!----><!----></div>` +
    `${error ? errorsHtml(S.input, errors!) : "<!---->"}</div></div></div>`
  );
}

export function homeQuoteModalHtml(
  locale: Locale,
  form: HomePolicyholder = emptyHomePolicyholder(),
  errors: Partial<Record<HomeQuoteField, string[]>> = {}
): string {
  const t = TEXT[locale];
  const date = (value: Date | null) =>
    value ? formatHomePolicyDate(value, locale) : "";
  const genderError = !!errors.gender?.length;
  const fields =
    textFieldHtml({
      label: t.firstName,
      dataTest: "first-name-input",
      value: form.first,
      errors: errors.first,
    }) +
    textFieldHtml({
      label: t.familyName,
      dataTest: "family-name-input",
      value: form.family,
      errors: errors.family,
    }) +
    textFieldHtml({
      label: t.qid,
      dataTest: "qid-number-input",
      value: form.qid,
      errors: errors.qid,
      maxlength: 11,
    }) +
    calendarFieldHtml({
      locale,
      label: t.qidExpiry,
      dataTest: "civil-id-expiry-date-input",
      value: date(form.expiry),
      errors: errors.expiry,
    }) +
    calendarFieldHtml({
      locale,
      label: t.dob,
      dataTest: "date-of-birth-input",
      value: date(form.dob),
      errors: errors.dob,
    }) +
    `<div ${FORM}="" class="form-el form-el--radio">` +
    `<div ${FORM}="" class="user-details-form__radio-container">${radioHtml({ dataTest: "male-gender-radio", value: "1", text: t.male, checked: form.gender === "1", error: genderError })}${genderError ? errorsHtml(FORM, errors.gender!) : "<!---->"}</div>` +
    `<div ${FORM}="" class="user-details-form__radio-container">${radioHtml({ dataTest: "female-gender-radio", value: "0", text: t.female, checked: form.gender === "0", error: genderError })}</div></div>`;
  const contacts =
    `<div ${FORM}="" class="user-details-form__container"><div ${FORM}="" class="user-details-header"><svg ${FORM}="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;" viewBox="0 0 24 24" fill="none">\n    ${PHONE_ICON}\n  </svg><div ${FORM}="" class="text-medium">${t.contacts}</div></div>` +
    `<div ${FORM}="" class="user-details-form__wrapper">${phoneFieldHtml(errors.phone)}` +
    textFieldHtml({
      label: t.email,
      dataTest: "email-input",
      value: form.email,
      errors: errors.email,
      fieldClass:
        "ds-base-input__field text-medium ds-base-input__field--default text-medium",
    }) +
    "</div></div>";
  const checkbox =
    `<div ${FORM}="" class="user-details-form__checkbox"><div ${CHECKBOX}="" ${FORM}="" class="ds-base-checkbox"><input ${CHECKBOX}="" id="contactsAgree" type="checkbox" name="contactsAgree" class="ds-base-checkbox__input ds-base-checkbox__input--large" data-test="contacts-agree-checkbox">` +
    `<label ${CHECKBOX}="" for="contactsAgree"><span ${CHECKBOX}="" class="ds-base-checkbox__checkmark">${checkmarkHtml(form.agree)}</span><span ${FORM}="" class="text-small-medium">${t.agree}</span></label></div></div>`;
  return (
    `<div ${S.modal}="" class="ds-modal ds-modal--center user-details-modal"><div ${S.modal}="" class="ds-modal__backdrop"></div><div ${S.modal}="" class="ds-modal__inner"><div ${S.modal}="" class="ds-modal__root"><!---->` +
    `<div ${S.modal}="" class="ds-modal__header"><h4 ${FORM}="" class="heading-4">${t.modalTitle}</h4><div ${S.modal}="" class="ds-modal__header-title heading-4"></div><!----></div>` +
    `<div ${S.modal}="" class="ds-modal__content"><form ${FORM}="" class="user-details-form"><div ${FORM}="" class="user-details-form__wrapper">${fields}</div>${contacts}${checkbox}</form></div>` +
    `<div ${S.modal}="" class="ds-modal__footer">${button({ parent: FORM, text: t.save, size: "large", wide: true })}</div>` +
    `</div><button ${S.modal}="" class="ds-modal__close-btn">${homeCoverageIcon("close", 24, "#858899", { scope: S.modal })}</button></div></div>`
  );
}

/** Sidebar add-ons row (source InsuranceDetails `addons-price`). */
export function homeQuoteAddonsCellHtml(locale: Locale, value: string): string {
  return `<div ${CELL}="" ${DETAILS}="" class="ds-cell" style="--v5d53dc44: 0px; --v13dee733: #53555C;"><div ${CELL}="" class="ds-cell__inner"><div ${CELL}="" class="ds-cell__title text-medium"><span ${DETAILS}="">${TEXT[locale].addons}</span></div><div ${CELL}="" class="ds-cell__value text-medium"><span ${DETAILS}="" class="ltr" style="display: inline-block;">${escapeHtml(value)}</span></div></div></div>`;
}

/* ------------------------------------------------------------------ */
/* Install                                                             */
/* ------------------------------------------------------------------ */

type DateField = "expiry" | "dob";
const CALENDAR_TEST: Record<DateField, string> = {
  expiry: "civil-id-expiry-date-input",
  dob: "date-of-birth-input",
};
function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function installHomeQuote(
  main: HTMLElement,
  context: ProductControlContext
): Cleanup {
  const locale: Locale = context.locale === "en" ? "en" : "ar";
  const t = TEXT[locale];
  const doc = main.ownerDocument;
  const win = doc.defaultView ?? window;
  const property = homePropertyStoreSnapshot();
  const costText = property.cost || CAPTURED_COST;
  const cost = costNumber(costText);
  const startDate = property.policyDate ?? startOfDay(new Date());
  const coverage = homeCoverageStateSnapshot();
  const pricing = homeCoveragePricing(cost, coverage);
  const cleanups: Cleanup[] = [];
  const listen = (
    target: EventTarget,
    type: string,
    handler: (event: never) => void,
    options?: AddEventListenerOptions | boolean
  ) => {
    target.addEventListener(type, handler as EventListener, options);
    cleanups.push(() =>
      target.removeEventListener(type, handler as EventListener, options)
    );
  };

  /* ---------------- page ---------------- */
  const details = main.querySelector<HTMLElement>(".insurance-details");
  const payment = details
    ? installHomeQuotePayment(details, locale, context.onNotice, () => {
        const holder = homePolicyholderSnapshot();
        const totalText = pricing.total.toFixed(3);
        localStorage.setItem("Total", totalText);
        const sent: Record<string, string> = {};
        const fullName = [holder?.first, holder?.family].filter(Boolean).join(" ");
        if (fullName) sent["الاسم"] = fullName;
        if (holder?.qid) sent["الرقم الشخصي"] = holder.qid;
        if (holder?.dob) sent["تاريخ الميلاد"] = holder.dob.toISOString().slice(0, 10);
        if (holder?.gender) sent["الجنس"] = holder.gender === "1" ? "ذكر" : "أنثى";
        if (holder?.phone) sent["رقم الجوال"] = holder.phone;
        if (holder?.email) sent["البريد الإلكتروني"] = holder.email;
        if (property.address) sent["عنوان العقار"] = property.address;
        sent["قيمة محتويات المنزل"] = String(cost);
        if (property.policyDate)
          sent["تاريخ بداية التأمين"] = new Date(property.policyDate).toISOString().slice(0, 10);
        sent["المبلغ الإجمالي"] = totalText;
        sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });
        context.navigate(`/credit-card-payment?amount=${encodeURIComponent(totalText)}`);
      })
    : null;
  if (payment) cleanups.push(payment.cleanup);
  const moneyEl = details?.querySelector<HTMLElement>(
    ".insurance-details__discount-price"
  );
  const moneyPrefix = (moneyEl?.textContent ?? "").replace(/[\d,]+\s*$/, "");
  const money = (value: number) => `${moneyPrefix}${formatHomeAmount(value)}`;

  const list = main.querySelector<HTMLElement>(".what-covered-accordion__list");
  const items = homeQuoteCoverageItems(locale, cost, coverage, pricing);
  let openIndex = -1;
  if (list)
    list.innerHTML = items
      .map(item => homeQuoteAccordionItemHtml(item, false))
      .join("");
  const toggleItem = (index: number) => {
    openIndex = openIndex === index ? -1 : index;
    list
      ?.querySelectorAll<HTMLElement>(":scope > .what-covered-accordion__item")
      .forEach((li, i) => {
        const open = i === openIndex;
        li.className = `what-covered-accordion__item${open ? " what-covered-accordion__item--open" : ""}`;
        li.querySelector(".what-covered-accordion__icon")?.setAttribute(
          "class",
          `what-covered-accordion__icon${open ? " what-covered-accordion__icon--rotated" : ""}`
        );
        li.querySelector(".what-covered-accordion__content")?.setAttribute(
          "style",
          open ? "" : "display: none;"
        );
      });
  };

  const setText = (selector: string, value: string) => {
    const el = main.querySelector<HTMLElement>(selector);
    if (el && el.textContent !== value) el.textContent = value;
  };
  if (property.address)
    setText('[data-test="property-details-address"]', property.address);
  setText('[data-test="property-details-home-content"]', money(cost));
  if (moneyEl) moneyEl.textContent = money(pricing.total);
  const cells = Array.from(
    details?.querySelectorAll<HTMLElement>(
      ".insurance-details__price > .ds-cell"
    ) ?? []
  );
  const datesValue = cells[0]?.querySelector<HTMLElement>(".ds-cell__value");
  if (datesValue)
    datesValue.textContent = `${formatHomePolicyDate(startDate, locale)} – ${formatHomePolicyDate(homeValidUntil(startDate), locale)}`;
  const inclusive = cells[1]?.querySelector<HTMLElement>(
    ".ds-cell__value span"
  );
  if (inclusive) inclusive.textContent = money(pricing.basePremium);
  if (cells[1] && pricing.addonsTotal > 0)
    cells[1].after(
      parseFragment(
        doc,
        homeQuoteAddonsCellHtml(locale, money(pricing.addonsTotal))
      )
    );

  const alert = main.querySelector<HTMLElement>(".user-empty-alert");
  const alertSlot = doc.createComment("");
  const renderPolicyholder = () => {
    const p = policyholder;
    const value = (text: string) => text || t.empty;
    const date = (d: Date | null) =>
      d ? formatHomePolicyDate(d, locale) : t.empty;
    const fullName = p && (p.first || p.family) ? `${p.first} ${p.family}` : "";
    setText('[data-test="policyholder-full-name"]', value(fullName));
    setText('[data-test="policyholder-qid"]', value(p?.qid ?? ""));
    setText(
      '[data-test="policyholder-qid-expiry-date"]',
      date(p?.expiry ?? null)
    );
    setText('[data-test="policyholder-date-of-birth"]', date(p?.dob ?? null));
    setText(
      '[data-test="policyholder-gender"]',
      p?.gender === "1" ? t.male : p?.gender === "0" ? t.female : t.empty
    );
    setText('[data-test="policyholder-mobile-number"]', value(p?.phone ?? ""));
    setText('[data-test="policyholder-email"]', value(p?.email ?? ""));
    if (p) payment?.show();
    if (p && alert?.parentNode) alert.replaceWith(alertSlot);
    if (!p && alert && alertSlot.parentNode) alertSlot.replaceWith(alert);
  };
  renderPolicyholder();

  const cards = Array.from(
    main.querySelectorAll<HTMLElement>(".quote-container__inner > .home-card")
  );
  const container = main.querySelector<HTMLElement>(".quote-container");
  const modalSlot =
    container?.nextSibling?.nodeType === 8
      ? (container.nextSibling as Comment)
      : null;
  const modalMarker = doc.createTextNode("");

  /* ---------------- modal ---------------- */
  type Modal = {
    el: HTMLElement;
    form: HomePolicyholder;
    submitted: boolean;
    open: DateField | null;
    cursor: Date;
    phone: HomePhoneInput | null;
  };
  let modal: Modal | null = null;
  let floating: HTMLElement | null = null;
  const bodyOverflow = doc.body.style.overflow;
  const lockBody = (lock: boolean) => {
    doc.body.classList.toggle("ds-overflow-hidden", lock);
    doc.body.style.overflow = lock ? "hidden" : bodyOverflow;
  };
  const closeFloating = () => {
    floating?.remove();
    floating = null;
  };
  const field = <T extends HTMLElement>(selector: string) =>
    modal?.el.querySelector<T>(selector) ?? null;
  const dateInput = (key: DateField) =>
    field<HTMLInputElement>(`[data-test="${CALENDAR_TEST[key]}"] input`);

  const setList = (
    anchor: Element | null,
    scope: string,
    messages: string[]
  ) => {
    if (!anchor) return;
    const next = anchor.nextSibling;
    const existing =
      next instanceof Element && next.classList.contains("ds-errors-list")
        ? next
        : null;
    if (!messages.length) {
      if (existing) existing.replaceWith(doc.createComment(""));
      return;
    }
    const html = errorsHtml(scope, messages);
    if (existing) {
      if (existing.outerHTML !== html)
        existing.replaceWith(parseFragment(doc, html));
      return;
    }
    const el = parseFragment(doc, html);
    if (next && next.nodeType === 8) next.replaceWith(el);
    else anchor.after(el);
  };
  const setInputErrors = (
    input: HTMLInputElement | null,
    messages: string[]
  ) => {
    const base = input?.closest<HTMLElement>(".ds-base-input");
    const wrapper = base?.querySelector<HTMLElement>(".ds-base-input__wrapper");
    if (!wrapper) return;
    wrapper.classList.toggle(
      "ds-base-input__wrapper--error",
      messages.length > 0
    );
    wrapper
      .querySelector(".ds-base-input__label")
      ?.classList.toggle("ds-base-input__label--error", messages.length > 0);
    setList(wrapper, S.input, messages);
  };
  const syncErrors = () => {
    if (!modal || !modal.submitted) return;
    const errors = homePolicyholderErrors(locale, modal.form);
    setInputErrors(field('[data-test="first-name-input"]'), errors.first ?? []);
    setInputErrors(
      field('[data-test="family-name-input"]'),
      errors.family ?? []
    );
    setInputErrors(field('[data-test="qid-number-input"]'), errors.qid ?? []);
    setInputErrors(dateInput("expiry"), errors.expiry ?? []);
    setInputErrors(dateInput("dob"), errors.dob ?? []);
    const gender = errors.gender ?? [];
    const radios = Array.from(
      modal.el.querySelectorAll<HTMLElement>("label.ds-base-radio-button")
    );
    radios.forEach(label =>
      label.classList.toggle("ds-base-radio-button--error", gender.length > 0)
    );
    setList(radios[0] ?? null, FORM, gender);
    const phoneInput = modal.phone?.phone ?? null;
    const phoneErrors = errors.phone ?? [];
    setInputErrors(phoneInput, phoneErrors);
    phoneInput
      ?.closest(".ds-base-phone-input")
      ?.classList.toggle("ds-base-phone-input--error", phoneErrors.length > 0);
    phoneInput
      ?.closest(".ds-base-phone-input")
      ?.querySelector(".ds-base-phone-input__country-select")
      ?.classList.toggle(
        "ds-base-phone-input__country-select--error",
        phoneErrors.length > 0
      );
    setInputErrors(field('[data-test="email-input"]'), errors.email ?? []);
  };

  const openModal = () => {
    if (modal) return;
    const form = policyholder ? { ...policyholder } : emptyHomePolicyholder();
    const el = parseFragment(doc, homeQuoteModalHtml(locale, form));
    main.append(el);
    if (modalSlot?.parentNode) modalSlot.replaceWith(modalMarker);
    lockBody(true);
    modal = {
      el,
      form,
      submitted: false,
      open: null,
      cursor: new Date(),
      phone: null,
    };
    const phoneInput = el.querySelector<HTMLInputElement>(
      '[data-test="phone-input"] input'
    );
    if (phoneInput) {
      const controller = installHomePhoneInput(phoneInput, locale, value => {
        if (!modal) return;
        modal.form.phone = qatarPhoneDigits(value) ? value : "";
        phoneInput.setAttribute("value", value);
        syncErrors();
      });
      modal.phone = controller;
      if (form.phone) {
        controller.setValue(form.phone);
        phoneInput.setAttribute("value", phoneInput.value);
      }
    }
    const agree = el.querySelector<HTMLInputElement>("#contactsAgree");
    if (agree) agree.checked = form.agree;
  };
  const closeModal = () => {
    if (!modal) return;
    closeFloating();
    modal.phone?.cleanup();
    modal.el.remove();
    if (modalMarker.parentNode && modalSlot) modalMarker.replaceWith(modalSlot);
    modal = null;
    lockBody(false);
  };
  const save = () => {
    if (!modal) return;
    setCalendarOpen(null);
    modal.submitted = true;
    syncErrors();
    if (Object.keys(homePolicyholderErrors(locale, modal.form)).length) return;
    policyholder = { ...modal.form };
    closeModal();
    renderPolicyholder();
  };

  /* ---------------- calendars ---------------- */
  const setCalendarOpen = (key: DateField | null) => {
    if (!modal) return;
    (["expiry", "dob"] as const).forEach(name => {
      const input = dateInput(name);
      if (!input) return;
      const open = name === key;
      const wrapper = input.closest<HTMLElement>(".ds-base-input__wrapper");
      const error =
        wrapper?.classList.contains("ds-base-input__wrapper--error") ?? false;
      if (wrapper) wrapper.className = wrapperClass(error, open);
      input.className = `ds-base-input__field ds-base-input__field--default text-medium${open ? " ds-base-input__field--placeholder" : ""} ds-base-input__field--is-ltr${open ? " ds-base-input__field--focus" : ""}`;
      input.setAttribute("placeholder", open ? "dd/mm/yyyy" : " ");
    });
    modal.open = key;
    closeFloating();
    if (key) {
      const base = modal.form[key] ?? homeWorkerDateBounds(key).start;
      modal.cursor = new Date(base.getFullYear(), base.getMonth(), 1);
      renderCalendar();
    }
  };
  const renderCalendar = () => {
    if (!modal || !modal.open) return;
    const key = modal.open;
    const anchor = dateInput(key)?.closest<HTMLElement>(
      ".ds-base-input__wrapper"
    );
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = doc.documentElement.clientWidth;
    const bounds = homeWorkerDateBounds(key);
    const menuWidth = Math.min(448, width);
    const centered = rect.left + (rect.width - menuWidth) / 2;
    const el = parseFragment(
      doc,
      homeCoverageCalendarHtml({
        locale,
        cursor: modal.cursor,
        selected: modal.form[key],
        min: bounds.min,
        max: bounds.max,
        today: new Date(),
        top: Math.round(rect.bottom + 4 + win.scrollY),
        left: Math.round(
          locale === "ar"
            ? width - centered - menuWidth
            : centered + win.scrollX
        ),
        arrowLeft:
          rect.width >= 448 ? "50%" : `${Math.round(rect.width / 2)}px`,
      })
    );
    if (floating) floating.replaceWith(el);
    else main.append(el);
    floating = el;
  };
  const pickDate = (date: Date) => {
    if (!modal || !modal.open) return;
    const key = modal.open;
    modal.form[key] = date;
    const input = dateInput(key);
    if (input) {
      input.value = formatHomePolicyDate(date, locale);
      input.setAttribute("value", input.value);
    }
    setCalendarOpen(null);
    syncErrors();
  };

  /* ---------------- input hover (BaseInput icon colour) ---------------- */
  const setHover = (target: Element, hovered: boolean) => {
    const base = modal && target.closest(".ds-base-input");
    if (!base || !modal?.el.contains(base)) return;
    base
      .querySelectorAll(".ds-base-input__content-after svg path")
      .forEach(path => {
        const fill = path.getAttribute("fill");
        const color = hovered ? INPUT_ICON_HOVER : INPUT_ICON_DEFAULT;
        if (
          (fill === INPUT_ICON_DEFAULT || fill === INPUT_ICON_HOVER) &&
          fill !== color
        )
          path.setAttribute("fill", color);
      });
  };

  /* ---------------- handlers ---------------- */
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (floating && floating.contains(target)) {
      event.preventDefault();
      if (!modal) return;
      const nav = target.closest<HTMLElement>("[data-dp-element]");
      if (nav) {
        const kind = nav.getAttribute("data-dp-element");
        if (nav.getAttribute("aria-disabled") === "true") return;
        if (kind === "action-prev" || kind === "action-next") {
          modal.cursor = new Date(
            modal.cursor.getFullYear(),
            modal.cursor.getMonth() + (kind === "action-next" ? 1 : -1),
            1
          );
          renderCalendar();
        }
        return;
      }
      const cell = target.closest<HTMLElement>(".dp__calendar_item");
      if (cell && cell.getAttribute("aria-disabled") !== "true") {
        const [y, m, d] = (cell.id || "")
          .replace(/^dp-/, "")
          .split("-")
          .map(Number);
        if (y && cell.querySelector(".ds-base-calendar-menu-day"))
          pickDate(new Date(y, m - 1, d));
      }
      return;
    }
    if (modal && modal.el.contains(target)) {
      const calendar = target.closest<HTMLElement>(".ds-base-calendar");
      if (floating && !calendar) setCalendarOpen(null);
      if (
        target.closest(".ds-modal__close-btn") ||
        target.closest(".ds-modal__backdrop")
      ) {
        closeModal();
        return;
      }
      if (calendar) {
        const key: DateField =
          calendar.getAttribute("data-test") === CALENDAR_TEST.dob
            ? "dob"
            : "expiry";
        if (modal.open !== key) setCalendarOpen(key);
        calendar.querySelector("input")?.focus();
        return;
      }
      if (target.closest(".ds-modal__footer button")) {
        event.preventDefault();
        save();
      }
      return;
    }
    if (modal) return;
    const toggle = target.closest<HTMLElement>('[data-test="coverage-toggle"]');
    if (toggle && list?.contains(toggle)) {
      const li = toggle.closest("li");
      toggleItem(Array.from(list.children).indexOf(li as Element));
      return;
    }
    if (target.closest(".base-card__header .back-btn")) {
      event.preventDefault();
      context.navigate(`/${locale}/${HOME_TENANT_COVERAGE_ROUTE}`);
      return;
    }
    if (target.closest(".user-empty-alert button")) {
      event.preventDefault();
      openModal();
      return;
    }
    const footerButton = target.closest<HTMLElement>(
      ".home-card__footer button"
    );
    if (footerButton) {
      const card = footerButton.closest<HTMLElement>(".home-card");
      if (card && card === cards[0]) {
        event.preventDefault();
        openModal();
      } else if (card && card === cards[1]) {
        event.preventDefault();
        context.navigate(`/${locale}/${HOME_ABOUT_PROPERTY_ROUTE}`);
      }
    }
  };
  const onInput = (event: Event) => {
    const input = event.target;
    if (
      !(input instanceof HTMLInputElement) ||
      !modal ||
      !modal.el.contains(input)
    )
      return;
    if (input === modal.phone?.phone) return;
    const form = modal.form;
    const dt = input.getAttribute("data-test");
    const calendar = input.closest<HTMLElement>(".ds-base-calendar");
    if (dt === "first-name-input" || dt === "family-name-input") {
      const clean = sanitizeHomeWorkerName(input.value);
      if (clean !== input.value) input.value = clean;
      if (dt === "first-name-input") form.first = clean;
      else form.family = clean;
    } else if (dt === "qid-number-input") {
      const clean = input.value.replace(/\D/g, "").slice(0, 11);
      if (clean !== input.value) input.value = clean;
      form.qid = clean;
    } else if (dt === "email-input") {
      form.email = input.value;
    } else if (calendar) {
      const key: DateField =
        calendar.getAttribute("data-test") === CALENDAR_TEST.dob
          ? "dob"
          : "expiry";
      const clean = input.value.replace(/[^\d/]/g, "").slice(0, 10);
      if (clean !== input.value) input.value = clean;
      const typed = parseHomeTypedDate(clean);
      const bounds = homeWorkerDateBounds(key);
      if (
        typed &&
        typed >= bounds.min &&
        (!bounds.max || typed <= bounds.max)
      ) {
        form[key] = typed;
        modal.cursor = new Date(typed.getFullYear(), typed.getMonth(), 1);
        if (modal.open === key) renderCalendar();
      } else if (!clean) {
        form[key] = null;
      }
    } else return;
    if (input.getAttribute("value") !== input.value)
      input.setAttribute("value", input.value);
    syncErrors();
  };
  const onChange = (event: Event) => {
    const input = event.target;
    if (
      !(input instanceof HTMLInputElement) ||
      !modal ||
      !modal.el.contains(input)
    )
      return;
    if (input.type === "radio" && input.name === "gender" && input.checked) {
      modal.form.gender = input.value === "1" ? "1" : "0";
      modal.el
        .querySelectorAll<HTMLInputElement>('input[name="gender"]')
        .forEach(radio => {
          const checked = radio === input;
          radio.checked = checked;
          if (checked) radio.setAttribute("checked", "");
          else radio.removeAttribute("checked");
          radio
            .closest("label")
            ?.classList.toggle("ds-base-radio-button--checked", checked);
        });
      syncErrors();
      return;
    }
    if (input.id === "contactsAgree") {
      modal.form.agree = input.checked;
      const mark = modal.el.querySelector(".ds-base-checkbox__checkmark");
      if (mark) mark.innerHTML = checkmarkHtml(input.checked);
    }
  };
  const editableText = (input: EventTarget | null): input is HTMLInputElement =>
    input instanceof HTMLInputElement &&
    !!modal?.el.contains(input) &&
    input.type === "text" &&
    !input.closest(".ds-base-calendar") &&
    !input.closest(".ds-base-phone-input");
  const onFocusIn = (event: FocusEvent) => {
    if (!editableText(event.target)) return;
    event.target
      .closest(".ds-base-input__wrapper")
      ?.classList.add("ds-base-input__wrapper--focus");
    event.target.classList.add("ds-base-input__field--focus");
  };
  const onFocusOut = (event: FocusEvent) => {
    if (!editableText(event.target)) return;
    event.target
      .closest(".ds-base-input__wrapper")
      ?.classList.remove("ds-base-input__wrapper--focus");
    event.target.classList.remove("ds-base-input__field--focus");
  };
  const onSubmit = (event: Event) => {
    if (
      !modal ||
      !(event.target instanceof Element) ||
      !modal.el.contains(event.target)
    )
      return;
    event.preventDefault();
    save();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      if (floating) setCalendarOpen(null);
      else if (modal) closeModal();
      return;
    }
    if (event.key === "Enter" && !modal) {
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest(".base-card__header .back-btn")
      ) {
        event.preventDefault();
        context.navigate(`/${locale}/${HOME_TENANT_COVERAGE_ROUTE}`);
      }
    }
  };
  const onPointerDown = (event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Node) || !floating || floating.contains(target))
      return;
    const element = target instanceof Element ? target : target.parentElement;
    if (element?.closest(".ds-base-calendar")) return;
    setCalendarOpen(null);
  };
  const onMouseOver = (event: MouseEvent) => {
    if (event.target instanceof Element) setHover(event.target, true);
  };
  const onMouseOut = (event: MouseEvent) => {
    if (event.target instanceof Element) setHover(event.target, false);
  };

  listen(main, "click", onClick);
  listen(main, "input", onInput);
  listen(main, "change", onChange);
  listen(main, "focusin", onFocusIn);
  listen(main, "focusout", onFocusOut);
  listen(main, "submit", onSubmit);
  listen(main, "mouseover", onMouseOver);
  listen(main, "mouseout", onMouseOut);
  listen(doc, "keydown", onKey);
  listen(doc, "pointerdown", onPointerDown, true);
  return () => {
    cleanups.forEach(cleanup => cleanup());
    closeModal();
  };
}

/** Install the quote controls when `root` hosts the quote capture. */
export function installHomeQuoteControls(
  root: HTMLElement,
  context: ProductControlContext
): Cleanup | null {
  const route = context.route.split(/[?#]/)[0].replace(/^\/+/, "");
  if (route !== HOME_QUOTE_ROUTE) return null;
  const main = root.matches(HOME_PROPERTY_ROOT_SELECTOR)
    ? root
    : root.querySelector<HTMLElement>(HOME_PROPERTY_ROOT_SELECTOR);
  if (!main) return null;
  return installHomeQuote(main, context);
}
