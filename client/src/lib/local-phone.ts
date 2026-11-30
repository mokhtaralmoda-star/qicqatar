/** Client-only formatting. Never persists or transmits the number. */
export function qatarPhoneDigits(value: string): string {
  const normalized = value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0));
  let digits = normalized.replace(/\D/g, "");
  if (digits.startsWith("00974")) digits = digits.slice(5);
  else if (
    digits.startsWith("974") &&
    (normalized.trimStart().startsWith("+") || digits.length > 8)
  )
    digits = digits.slice(3);
  return digits.slice(0, 8);
}

export function formatQatarPhone(value: string): string {
  const digits = qatarPhoneDigits(value);
  if (!digits) return "";
  return `+974 ${digits.slice(0, 4)}${digits.length > 4 ? ` ${digits.slice(4)}` : ""}`;
}

export function isCompleteQatarPhone(value: string): boolean {
  return qatarPhoneDigits(value).length === 8;
}
