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