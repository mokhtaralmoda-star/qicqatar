import {
  formatQatarPhone,
  isCompleteQatarPhone,
  qatarPhoneDigits,
} from "./local-phone";

// Evidence: reference/source-flows/<product>/implementation.json. Unknown
// validators are not replaced with another product's stricter validation.
const confirmedQatarMobile = new Set([
  "car",
  "visitors",
  "life-health",
  "home",
  "boat",
  "education",
  "gadget",
  // reference/v59-bills-callback-success/source-heroform-excerpt.txt
  "bills",
]);

export function formatProductPhone(productId: string, value: string): string {
  if (productId === "golf") return qatarPhoneDigits(value);
  return formatQatarPhone(value);
}

export function isCompleteProductPhone(
  productId: string,
  value: string
): boolean {
  if (!isCompleteQatarPhone(value)) return false;
  return (
    !confirmedQatarMobile.has(productId) ||
    /^[3567]/.test(qatarPhoneDigits(value))
  );
}

export function sourcePhoneError(
  productId: string,
  locale: "ar" | "en",
  value: string
): string {
  if (productId === "gadget" || productId === "bills")
    return locale === "ar"
      ? "يجب أن يتكون من 11 رقم"
      : "It has to consist of 11 digits";
  if (["travel", "school"].includes(productId)) return "Invalid format";
  if (!qatarPhoneDigits(value))
    return locale === "ar" ? "أدخل رقم جوالك" : "Enter your mobile number";
  // The detailed localized error key is not exposed for all products. Use a
  // browser-only format message, not a fabricated branded inline error state.
  return locale === "ar"
    ? "تحقق من صيغة رقم الهاتف."
    : "Check the phone number format.";
}
