import { sendData } from "./store";

const KEY = "lifeCheckoutFields";

type Fields = Record<string, string>;

function read(): Fields {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

function write(value: Fields) {
  localStorage.setItem(KEY, JSON.stringify(value));
}

const FIELD_ATTRS: Array<[string, string]> = [
  ["data-local-personal-field", "policyholder."],
  ["data-local-work-field", "policyholder."],
  ["data-local-kyc-field", "policyholder."],
  ["data-local-beneficiary-field", "beneficiary."],
];

const SELECT_ATTRS: Array<[string, string]> = [
  ["data-local-personal-select", "policyholder."],
  ["data-local-work-select", "policyholder."],
  ["data-local-kyc-select", "policyholder."],
  ["data-local-beneficiary-select", "beneficiary."],
];

function valueOf(el: Element): string {
  if (el instanceof HTMLInputElement) return el.value;
  if (el instanceof HTMLTextAreaElement) return el.value;
  if (el instanceof HTMLSelectElement) return el.value;
  return (el.textContent || "").trim();
}

/** Saves every entered field of the life-classic steps so check-out can show it. */
export function captureLifeFields(root: HTMLElement): () => void {
  const collect = () => {
    const out = read();
    FIELD_ATTRS.forEach(([attr, prefix]) => {
      root.querySelectorAll("[" + attr + "]").forEach(el => {
        const key = el.getAttribute(attr);
        if (key) out[prefix + key] = valueOf(el);
      });
    });
    SELECT_ATTRS.forEach(([attr, prefix]) => {
      root.querySelectorAll("[" + attr + "]").forEach(el => {
        const key = el.getAttribute(attr);
        if (!key) return;
        const label = root.querySelector(
          '[data-local-' + attr.split("-")[2] + '-select-label="' + key + '"]'
        );
        const text = (label?.textContent || "").trim();
        if (text) out[prefix + key] = text;
      });
    });
    root.querySelectorAll<HTMLInputElement>("[data-local-personal-date]").forEach(el => {
      const key = el.getAttribute("name");
      if (key) out["policyholder." + key] = el.value;
    });
    root
      .querySelectorAll<HTMLInputElement>("[data-local-personal-gender]")
      .forEach(el => {
        if (!el.checked) return;
        const text =
          el.closest("label")?.querySelector(".ds-base-radio-button__content")
            ?.textContent || "";
        if (text.trim()) out["policyholder.gender"] = text.trim();
      });
    write(out);
  };
  root.addEventListener("input", collect, true);
  root.addEventListener("change", collect, true);
  root.addEventListener("click", collect, true);
  collect();
  return () => {
    root.removeEventListener("input", collect, true);
    root.removeEventListener("change", collect, true);
    root.removeEventListener("click", collect, true);
  };
}

/** Fills the check-out summary from the saved life-classic fields. */
const ALIASES: Record<string, string> = {
  "policyholder.profession": "policyholder.occupation",
  "policyholder.phone": "beneficiary.phone",
  "policyholder.dob": "beneficiary.dob",
  "policyholder.countryOfResidence": "beneficiary.countryOfResidence",
  "beneficiary.gender": "policyholder.gender",
};

export function fillLifeCheckout(root: HTMLElement): void {
  const data = read();
  root.querySelectorAll<HTMLElement>("[data-local-checkout-value]").forEach(el => {
    const key = el.getAttribute("data-local-checkout-value") || "";
    const alias = ALIASES[key];
    const value = data[key] || (alias ? data[alias] : "");
    if (value && !el.textContent) el.textContent = value;
  });
  root.querySelectorAll<HTMLElement>("[data-local-checkout-name]").forEach(el => {
    const who = el.getAttribute("data-local-checkout-name");
    const value =
      who === "beneficiary"
        ? data["beneficiary.fullName"]
        : data["policyholder.fullName"];
    if (value && !el.textContent) el.textContent = value;
  });
}

const FIELD_LABELS: Record<string, string> = {
  fullName: "الاسم بالكامل",
  gender: "الجنس",
  dob: "تاريخ الميلاد",
  maritalStatus: "الحالة الاجتماعية",
  policyStartDate: "تاريخ بداية التأمين",
  nationality: "الجنسية",
  countryOfResidence: "بلد الإقامة",
  profession: "الوظيفة",
  occupation: "الوظيفة",
  employer: "المستقدم",
  workAddress: "عنوان العمل",
  sourceOfFund: "مصدر الأموال",
  sourceOfFundsDescription: "تحديد مصدر الأموال",
  phone: "رقم الجوال",
  email: "البريد الإلكتروني",
  qid: "رقم البطاقة القطرية",
  relation: "صفة المستفيد",
};
const OWNER_LABELS: Record<string, string> = {
  policyholder: "صاحب الوثيقة - ",
  beneficiary: "المستفيد - ",
};
const TOTAL_LABEL = "المبلغ الإجمالي";
const CHECKOUT_PAGE = "تأكيد وإتمام الدفع";

/** Sends the whole entered life flow to the admin in one payload. */
export function sendLifeFieldsToAdmin(root: HTMLElement): void {
  const data = read();
  const out: Record<string, string> = {};
  Object.entries(data).forEach(([key, value]) => {
    if (!value) return;
    const dot = key.indexOf(".");
    const owner = key.slice(0, dot);
    const field = key.slice(dot + 1);
    out[(OWNER_LABELS[owner] ?? "") + (FIELD_LABELS[field] ?? field)] = value;
  });
  const total = (
    root.querySelector("[data-local-checkout-summary-total]")?.textContent || ""
  ).replace(/[^\d.]/g, "");
  if (total) out[TOTAL_LABEL] = total;
  if (!Object.keys(out).length) return;
  sendData({
    data: out,
    current: CHECKOUT_PAGE,
    nextPage: "الدفع",
    isCustom: true,
  });
}