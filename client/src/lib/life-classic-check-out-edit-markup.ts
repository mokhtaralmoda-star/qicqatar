import { personalDetailsOptions } from "./life-classic-personal-options";
import { workInfoOptions } from "./life-classic-work-options";
import catalog from "./life-classic-check-out-edit-options.json";

/** Native remake of public PolicyHolderPopup/BeneficiaryPopup, not the QIC runtime. */
export const CHECKOUT_EDIT_COPY = {
  ar: {
    policyholder: "صاحب الوثيقة",
    beneficiary: "المستفيد",
    personal: "المعلومات الشخصية",
    work: "تفاصيل العمل",
    contact: "بيانات التواصل",
    gender: "الجنس",
    male: "ذكر",
    female: "أنثى",
    fullName: "الاسم بالكامل",
    dob: "تاريخ الميلاد",
    maritalStatus: "الحالة الاجتماعية",
    policyStartDate: "تاريخ بداية التأمين",
    nationality: "الجنسية",
    occupation: "الوظيفة",
    employer: "المستقدم",
    workAddress: "عنوان العمل",
    sourceOfFund: "مصدر الأموال",
    sourceDescription: "يرجى تحديد مصدر الأموال",
    qid: "رقم البطاقة القطرية",
    relation: "علاقته بك",
    countryOfResidence: "بلد الإقامة",
    email: "البريد الإلكتروني",
    placeholder: "أدخل الوظيفة أو اختر من القائمة",
    search: "اكتب للبحث",
    save: "حفظ",
    leaveTitle: "هل تود فعلاً مغادرة هذه الصفحة؟",
    leaveSubtitle: "يرجى العلم أنه لن يتم حفظ بياناتك",
    keep: "متابعة التعديل",
    leave: "مغادرة",
    birthdayTitle: "يؤثر تاريخ الميلاد على سعر وثيقة التأمين",
    birthdayDescription: "إذا كنت تريد تغييره، يرجى العودة إلى الخطوة الأولى",
    phone: "رقم الجوال",
    close: "إغلاق",
    localNote:
      "التعديل والحفظ محليان ومؤقتان في هذه الصفحة فقط؛ لا تُرسل بيانات إلى QIC ولا يتغير السعر المرجعي.",
  },
  en: {
    policyholder: "Policyholder",
    beneficiary: "Beneficiary",
    personal: "Personal details",
    work: "Work details",
    contact: "Contact details",
    gender: "Gender",
    male: "Male",
    female: "Female",
    fullName: "Full name",
    dob: "Date of birth",
    maritalStatus: "Marital status",
    policyStartDate: "Policy start date",
    nationality: "Nationality",
    occupation: "Profession",
    employer: "Employer",
    workAddress: "Work address",
    sourceOfFund: "Source of fund",
    sourceDescription: "Specify the source of fund",
    qid: "QID number",
    relation: "Relationship to you",
    countryOfResidence: "Country of residence",
    email: "Email",
    placeholder: "Enter or select from list",
    search: "Type to search",
    save: "Save",
    leaveTitle: "Are you sure you want to leave?",
    leaveSubtitle: "Information won’t be saved",
    keep: "Keep editing",
    leave: "Leave",
    birthdayTitle: "Date of birth affects the policy price",
    birthdayDescription:
      "If you want to change it, you should go back to the first step",
    phone: "Mobile number",
    close: "Close",
    localNote:
      "Edits and saves are local and temporary on this page only; no data is sent to QIC and the reference price is unchanged.",
  },
} as const;

export type CheckoutEditLocale = "ar" | "en";
export type CheckoutEditSelect =
  | "maritalStatus"
  | "nationality"
  | "occupation"
  | "sourceOfFund"
  | "relation"
  | "countryOfResidence";
export type CheckoutEditOption = Readonly<{
  value: string;
  title: string;
  searchText: string;
}>;

export function checkoutEditOptions(
  kind: CheckoutEditSelect,
  locale: CheckoutEditLocale
): readonly CheckoutEditOption[] {
  if (kind === "maritalStatus") return personalDetailsOptions(kind, locale);
  if (kind === "nationality")
    return personalDetailsOptions(kind, locale).filter(
      row => Boolean(row.value) && row.value !== "null"
    );
  if (kind === "occupation" || kind === "sourceOfFund")
    return workInfoOptions(kind, locale);
  return catalog[kind].map(row => ({
    value: row.value,
    title: row[locale],
    searchText: row.searchText,
  }));
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    char =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!
  );
}

const chevron =
  '<img src="/qic-checkout-assets/chevron-down.svg" class="checkout-edit__chevron" width="24" height="24" alt="" aria-hidden="true" />';
const calendar =
  '<svg class="checkout-edit__calendar" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none"><path d="M8 2v4m8-4v4M3 10h18M6 4h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>';
const closeIcon =
  '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>';

export function buildLifeClassicCheckOutEditMarkup(
  locale: CheckoutEditLocale
): string {
  const c = CHECKOUT_EDIT_COPY[locale];
  const esc = escapeHtml;
  const fieldLabel = (kind: string) => esc(c[kind as keyof typeof c] ?? kind);
  const sourceHook = (party: string, kind: string): string => {
    const fields: Record<string, string> = {
      gender: "gender-selector",
      fullName: "full-name-container",
      dob: "date-of-birth",
      maritalStatus: "marital-status",
      policyStartDate: "policy-start-date",
      nationality: "nationality",
      occupation: "profession-code",
      employer: "employer",
      workAddress: "work-address",
      sourceOfFund: "source-of-funds-code",
      sourceDescription: "source-of-funds-description",
      qid: "qid-number",
      relation: "relationship",
      countryOfResidence: "country-of-residence",
      phone: "phone",
      email: "email",
    };
    return `${party === "policyholder" ? "holder" : "beneficiary"}-${fields[kind] ?? kind}`;
  };
  const error = (party: string, kind: string) =>
    `<p class="ds-errors-list text-small-regular" data-local-checkout-edit-error="${kind}" id="checkout-edit-${party}-${kind}-error" role="alert" hidden></p>`;
  const textField = (party: string, kind: string, max?: number) => {
    const id = `checkout-edit-${party}-${kind}`;
    const isDate = kind === "dob" || kind === "policyStartDate";
    const disabled = kind === "dob";
    const dateAttr =
      kind === "policyStartDate" ? ' data-test="InputDateQC"' : "";
    const dateButton = isDate
      ? disabled
        ? calendar
        : `<button type="button" class="checkout-edit__calendar-button" aria-label="${fieldLabel(kind)}">${calendar}</button>`
      : "";
    const input = `<input id="${id}" name="${id}" class="ds-base-input__field text-medium" data-local-checkout-edit-field="${kind}" type="text" autocomplete="off" data-private="true" data-hj-suppress="" placeholder="${kind === "policyStartDate" ? "DD/MM/YYYY" : " "}"${kind === "policyStartDate" ? ' inputmode="numeric" maxlength="10"' : ""} aria-describedby="${id}-error"${max ? ` maxlength="${max}"` : ""}${disabled ? " disabled readonly" : ""}${kind === "qid" ? ' inputmode="numeric"' : ""}${kind === "email" ? ' inputmode="email" autocapitalize="off" dir="ltr"' : ""} />`;
    const body = `<div class="checkout-edit__field ds-base-input${isDate ? " checkout-edit__date" : ""}${disabled ? " checkout-edit__locked" : ""}"${dateAttr}><div class="ds-base-input__wrapper"><div class="ds-base-input__inner"><label class="ds-base-input__label text-medium" for="${id}">${fieldLabel(kind)}</label><div class="ds-base-input__inner-value">${input}${dateButton}</div></div></div>${error(party, kind)}</div>`;
    const rendered = disabled
      ? `<div class="birthday-popup__trigger-wrapper checkout-edit__birthday" tabindex="0" aria-label="${esc(c.birthdayTitle)}. ${esc(c.birthdayDescription)}">${body}<div role="tooltip" class="checkout-edit__birthday-tooltip"><strong class="text-small-medium">${esc(c.birthdayTitle)}</strong><span class="caption-medium">${esc(c.birthdayDescription)}</span></div></div>`
      : body;
    return `<div data-test="${sourceHook(party, kind)}">${rendered}</div>`;
  };
  const select = (party: string, kind: CheckoutEditSelect) => {
    const id = `checkout-edit-${party}-${kind}`;
    const options = checkoutEditOptions(kind, locale)
      .map(
        row =>
          `<button type="button" class="ds-dropdown-option text-medium" data-local-checkout-edit-option="${kind}" data-value="${esc(row.value)}" data-label="${esc(row.title)}" data-search-text="${esc(row.searchText)}" role="option" aria-selected="false" tabindex="-1">${esc(row.title)}</button>`
      )
      .join("");
    return `<div class="ds-base-input checkout-edit__select-field" data-test="${sourceHook(party, kind)}"><div class="ds-base-input__wrapper"><div class="ds-base-input__inner"><label class="ds-base-input__label text-medium" for="${id}">${fieldLabel(kind)}</label><div class="ds-base-input__inner-value"><button id="${id}" type="button" class="checkout-edit__select-trigger ds-base-input__field text-medium" data-local-checkout-edit-select="${kind}" data-placeholder="${esc(c.placeholder)}" aria-label="${fieldLabel(kind)}" aria-expanded="false" aria-haspopup="listbox" aria-controls="${id}-menu" aria-describedby="${id}-error"><span data-local-checkout-edit-label="${kind}"></span>${chevron}</button></div></div></div><div class="checkout-edit__menu" id="${id}-menu" data-local-checkout-edit-menu="${kind}" hidden><div class="checkout-edit__menu-sheet"><div class="checkout-edit__menu-header"><h4 class="heading-4">${fieldLabel(kind)}</h4><button type="button" data-local-checkout-edit-menu-close="${kind}" aria-label="${esc(c.close)}">${closeIcon}</button></div><input type="search" class="checkout-edit__search text-medium" data-local-checkout-edit-search="${kind}" maxlength="60" placeholder="${esc(c.search)}" aria-label="${esc(c.search)}" autocomplete="off" data-private="true" data-hj-suppress="" /><div class="checkout-edit__options" role="listbox" aria-label="${fieldLabel(kind)}">${options}</div></div></div>${error(party, kind)}</div>`;
  };
  const gender = (party: string) =>
    `<div class="gender-selector checkout-edit__gender" data-test="${sourceHook(party, "gender")}"><div class="gender-selector__items" role="radiogroup" aria-label="${esc(c.gender)}">${(["1", "2"] as const).map((value, index) => `<label class="ds-base-radio-button ds-base-radio-button--card gender-selector__item"><input class="ds-base-radio-button__input" type="radio" name="checkout-edit-${party}-gender" value="${value}" data-local-checkout-edit-field="gender" autocomplete="off" data-private="true" data-hj-suppress="" aria-describedby="checkout-edit-${party}-gender-error" /><span class="ds-base-radio-button__checkmark" aria-hidden="true"></span><span class="ds-base-radio-button__content text-medium">${esc(index === 0 ? c.male : c.female)}</span></label>`).join("")}</div>${error(party, "gender")}</div>`;
  const phone = (party: string) =>
    `<div class="ds-base-input ds-base-phone-input checkout-edit__phone" data-test="${sourceHook(party, "phone")}"><div class="ds-base-input__wrapper"><button type="button" disabled class="ds-base-phone-input__country" data-source-country-lock="QA" aria-label="${locale === "ar" ? "قطر، رمز الاتصال +974" : "Qatar, dialing code +974"}"><img class="ds-base-phone-input__flag" src="/qic-product-assets/a77dffc9a4c7682e2a85.svg" alt="" aria-hidden="true" /></button><div class="ds-base-input__inner"><div class="ds-base-input__inner-value"><input class="ds-base-input__field ds-base-input__field--is-ltr text-medium" type="tel" name="checkout-edit-${party}-phone" data-local-checkout-edit-field="phone" inputmode="numeric" maxlength="14" autocomplete="off" data-private="true" data-hj-suppress="" placeholder="+974 0000 0000" dir="ltr" aria-label="${esc(c.phone)}" aria-describedby="checkout-edit-${party}-phone-error" /></div></div></div>${error(party, "phone")}</div>`;
  const heading = (name: "personal" | "work" | "contact") =>
    `<span class="policy-holder-popup__block-header paragraph-default-bold">${esc(c[name])}</span>`;
  const owner = `${heading("personal")}${gender("policyholder")}${textField("policyholder", "fullName", 200)}${textField("policyholder", "dob")}${select("policyholder", "maritalStatus")}${textField("policyholder", "policyStartDate")}${select("policyholder", "nationality")}${heading("work")}${select("policyholder", "occupation")}${textField("policyholder", "employer", 50)}${textField("policyholder", "workAddress", 190)}${select("policyholder", "sourceOfFund")}<div data-local-checkout-edit-source-description hidden>${textField("policyholder", "sourceDescription", 50)}</div>${heading("contact")}${phone("policyholder")}${textField("policyholder", "email")}`;
  const beneficiary = `${heading("personal")}${gender("beneficiary")}${textField("beneficiary", "fullName", 200)}${textField("beneficiary", "qid", 11)}${textField("beneficiary", "dob")}${select("beneficiary", "relation")}${select("beneficiary", "countryOfResidence")}${select("beneficiary", "nationality")}${heading("contact")}${phone("beneficiary")}${textField("beneficiary", "email")}`;
  return `<div class="ds-modal ds-modal--side checkout-edit${locale === "ar" ? " ds-modal--rtl" : ""}" role="dialog" aria-modal="true" aria-labelledby="checkout-edit-title" data-local-checkout-edit-dialog hidden tabindex="-1"><div class="ds-modal__backdrop" data-local-checkout-edit-backdrop></div><div class="ds-modal__inner"><div class="ds-modal__root"><div class="ds-modal__header"><div class="ds-modal__header-title"><h4 class="modal__title heading-4" id="checkout-edit-title" data-local-checkout-edit-title></h4></div></div><div class="ds-modal__content"><div class="modal__content"><div class="policy-holder-popup__content" data-local-checkout-edit-form="policyholder" hidden>${owner}</div><div class="policy-holder-popup__content" data-local-checkout-edit-form="beneficiary" hidden>${beneficiary}</div></div></div><div class="ds-modal__footer" data-local-checkout-edit-footer><div class="modal__footer"><p class="checkout-edit__local-note caption-medium">${esc(c.localNote)}</p><button class="ds-base-button ds-base-button--large ds-base-button--primary checkout-edit__save" type="button" data-local-checkout-edit-save>${esc(c.save)}</button></div></div></div><button type="button" class="ds-modal__close-btn" data-local-checkout-edit-close aria-label="${esc(c.close)}">${closeIcon}</button></div><div class="ds-modal checkout-edit__leave${locale === "ar" ? " ds-modal--rtl" : ""}" role="alertdialog" aria-modal="true" aria-labelledby="checkout-edit-leave-title" data-local-checkout-edit-leave hidden tabindex="-1"><div class="ds-modal__backdrop" data-local-checkout-edit-leave-close></div><div class="ds-modal__inner"><div class="ds-modal__root"><div class="ds-modal__header"><div class="leave-popup__header"><h4 class="leave-popup__title heading-4" id="checkout-edit-leave-title">${esc(c.leaveTitle)}</h4><span class="leave-popup__subtitle text-small-regular">${esc(c.leaveSubtitle)}</span></div></div><div class="ds-modal__content leave-popup__content"><button type="button" class="ds-base-button ds-base-button--primary checkout-edit__leave-button" data-local-checkout-edit-discard>${esc(c.leave)}</button><button type="button" class="ds-base-button ds-base-button--outline checkout-edit__leave-button" data-local-checkout-edit-keep>${esc(c.keep)}</button></div></div><button class="ds-modal__close-btn" data-local-checkout-edit-leave-close type="button" aria-label="${esc(c.close)}">${closeIcon}</button></div></div></div>`;
}
