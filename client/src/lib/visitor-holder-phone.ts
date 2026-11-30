import sourcePhoneMasks from "./visitor-holder-phone-masks.json";

/**
 * Source evidence: completion-v25/visitors/public-assets/ui-readable.js.
 *
 * `_r` (around source lines 5514-5757) is the PhoneInputQC mask catalogue.
 * PhoneInputQC's `E` computed value (around lines 21805-21808) compares the
 * model and mask after removing spaces. Its country-select handler (around
 * lines 21834-21841) replaces the model with the selected dial code, and its
 * initialisation (around lines 21921-21929) keeps that prefix in the model.
 * This module mirrors those display/mask rules only; it does not validate
 * international number ranges.
 */

type SourcePhoneMaskRow = {
  mask: string;
  placeholder: string;
};

export type VisitorHolderPhoneMask = Readonly<{
  /** ISO country code, or UNKNOWN for the source fallback pattern. */
  iso: string;
  /** The exact source mask, including its literal + calling-code prefix. */
  mask: string;
  /** The exact source placeholder, including its grouping. */
  placeholder: string;
  /** Literal calling-code prefix, for example "+974". */
  callingCode: string;
  /** Literal prefix as rendered by the source, including its trailing space. */
  prefix: string;
  /** Digits in callingCode, without the leading plus. */
  prefixDigits: string;
  /** Number of source mask slots after the calling-code prefix. */
  nationalDigitCount: number;
}>;

type SourcePhoneMaskTable = Record<string, SourcePhoneMaskRow>;

const sourceRows = sourcePhoneMasks as SourcePhoneMaskTable;

function isMaskSlot(character: string): boolean {
  // The captured catalogue uses #. Supporting * as a slot as well keeps this
  // pure interpreter compatible with the same source mask grammar if a source
  // row uses that variant in a later catalogue revision.
  return character === "#" || character === "*";
}

function maskPrefix(mask: string): string {
  const firstSlot = [...mask].findIndex(isMaskSlot);
  return firstSlot < 0 ? mask : mask.slice(0, firstSlot);
}

function maskSlotCount(mask: string): number {
  return [...mask].filter(isMaskSlot).length;
}

function callingCodeFromPrefix(prefix: string): string {
  const digits = /^\+(\d+)/.exec(prefix)?.[1] ?? "";
  return digits ? `+${digits}` : "";
}

function createMask(
  iso: string,
  row: SourcePhoneMaskRow
): VisitorHolderPhoneMask {
  const prefix = maskPrefix(row.mask);
  const callingCode = callingCodeFromPrefix(prefix);
  return Object.freeze({
    iso,
    mask: row.mask,
    placeholder: row.placeholder,
    callingCode,
    prefix,
    prefixDigits: callingCode.slice(1),
    nationalDigitCount: maskSlotCount(row.mask),
  });
}

const masks: Record<string, VisitorHolderPhoneMask> = {};
for (const [iso, row] of Object.entries(sourceRows))
  masks[iso] = createMask(iso, row);

/** All 243 source rows: UNKNOWN plus the country ISO rows in source order. */
export const visitorHolderPhoneMasks: Readonly<
  Record<string, VisitorHolderPhoneMask>
> = Object.freeze(masks);

/** Descriptive alias for integrations that call this a catalogue. */
export const visitorHolderPhoneMaskCatalogue = visitorHolderPhoneMasks;

function normalizedIso(countryIso: string | undefined): string {
  const candidate = (countryIso ?? "QA").trim().toUpperCase();
  return candidate && visitorHolderPhoneMasks[candidate]
    ? candidate
    : "UNKNOWN";
}

export function getVisitorHolderPhoneMask(
  countryIso = "QA"
): VisitorHolderPhoneMask {
  return visitorHolderPhoneMasks[normalizedIso(countryIso)];
}

function valueText(value: string | null | undefined): string {
  return value == null ? "" : String(value);
}

/**
 * Convert the Arabic-Indic and Eastern-Arabic-Indic digits accepted by the
 * existing local controls, then retain only ASCII digits. This is sanitising
 * for mask display, not international-number validation.
 */
export function normalizeVisitorHolderPhoneDigits(value: string): string {
  return valueText(value)
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/\D/g, "");
}

function nationalDigitsForInput(
  value: string,
  config: VisitorHolderPhoneMask
): string {
  const text = valueText(value);
  const digits = normalizeVisitorHolderPhoneDigits(text);
  if (!digits) return "";

  const trimmed = text.trimStart();
  const hasPlusPrefix = trimmed.startsWith("+");
  const hasInternational00Prefix = /^00/.test(trimmed);
  if (hasPlusPrefix) {
    return config.prefixDigits && digits.startsWith(config.prefixDigits)
      ? digits.slice(config.prefixDigits.length)
      : digits;
  }
  if (hasInternational00Prefix) {
    const without00 = digits.slice(2);
    return config.prefixDigits && without00.startsWith(config.prefixDigits)
      ? without00.slice(config.prefixDigits.length)
      : without00;
  }

  // PhoneInputQC's initial model is its dialCode without a leading plus. It
  // is also useful to accept that exact full source-shaped value when a
  // caller has not yet passed it through the visual mask.
  if (digits === config.prefixDigits) return "";
  if (
    config.prefixDigits &&
    digits.length === config.prefixDigits.length + config.nationalDigitCount &&
    digits.startsWith(config.prefixDigits)
  )
    return digits.slice(config.prefixDigits.length);

  // Unmarked digits are national digits. In particular, do not strip a
  // national number merely because it happens to start with its calling code.
  return digits;
}

function applySourceMask(
  config: VisitorHolderPhoneMask,
  nationalDigits: string
): string {
  if (config.iso === "UNKNOWN" && !nationalDigits) return "";

  const digits = nationalDigits.slice(0, config.nationalDigitCount);
  let output = "";
  let digitIndex = 0;
  let enteredSlot = false;

  for (const character of config.mask) {
    if (isMaskSlot(character)) {
      enteredSlot = true;
      if (digitIndex >= digits.length) break;
      output += digits[digitIndex++];
      continue;
    }

    // Keep the complete literal prefix, including the source's trailing
    // space, even while no national digits have been entered. After the
    // first slot, separators appear only when another digit follows them.
    if (!enteredSlot) {
      output += character;
    } else if (digitIndex < digits.length) {
      output += character;
    } else {
      break;
    }
  }
  return output;
}

/** Return the source placeholder, not a guessed grouping or length. */
export function getVisitorHolderPhonePlaceholder(countryIso = "QA"): string {
  return getVisitorHolderPhoneMask(countryIso).placeholder;
}

/** Alias spelling for callers that describe the value as a visible placeholder. */
export const getVisibleVisitorHolderPhonePlaceholder =
  getVisitorHolderPhonePlaceholder;

/**
 * Return the source-rendered literal prefix. For QA this is `"+974 "`, which
 * is what a blank PhoneInputQC model displays. It is not a national model
 * value and must not be passed back as national digits.
 */
export function getVisitorHolderPhonePrefix(countryIso = "QA"): string {
  const config = getVisitorHolderPhoneMask(countryIso);
  return config.iso === "UNKNOWN" ? "" : config.prefix;
}

/**
 * Source country selection replaces the model with the selected dial-code
 * prefix and clears the previous national digits. The overload accepting a
 * previous value makes the intended selection-handler use explicit while
 * deliberately ignoring that old value.
 */
export function retainVisitorHolderPhonePrefix(countryIso?: string): string;
export function retainVisitorHolderPhonePrefix(
  _previousValue: string,
  countryIso: string
): string;
export function retainVisitorHolderPhonePrefix(
  valueOrIso = "QA",
  countryIso?: string
): string {
  return getVisitorHolderPhonePrefix(countryIso ?? valueOrIso);
}

/**
 * Format either national digits or a source-style prefixed/pasted value using
 * the exact ISO mask. A blank known-country value returns the source prefix
 * (for example `"+974 "`), matching PhoneInputQC's initial rendered model.
 */
export function formatVisitorHolderPhone(
  value: string,
  countryIso = "QA"
): string {
  const config = getVisitorHolderPhoneMask(countryIso);
  return applySourceMask(config, nationalDigitsForInput(value, config));
}

/** Descriptive alias for input handlers. */
export const formatVisitorHolderPhoneInput = formatVisitorHolderPhone;

/**
 * Exact PhoneInputQC completion comparison for a source-shaped model: remove
 * whitespace from the model and the source mask, then compare lengths. This
 * intentionally does not claim that any digit sequence is internationally
 * valid.
 */
export function isVisitorHolderPhoneMaskComplete(
  value: string,
  countryIso = "QA"
): boolean {
  const config = getVisitorHolderPhoneMask(countryIso);
  return (
    valueText(value).replace(/\s/g, "").length ===
    config.mask.replace(/\s/g, "").length
  );
}

/**
 * Completion helper for local input handlers. It first applies the source
 * mask, so callers may pass either national digits or a source-shaped value;
 * the final comparison remains the exact source length comparison above.
 */
export function isCompleteVisitorHolderPhone(
  value: string,
  countryIso = "QA"
): boolean {
  return isVisitorHolderPhoneMaskComplete(
    formatVisitorHolderPhone(value, countryIso),
    countryIso
  );
}

export const isVisitorHolderPhoneComplete = isCompleteVisitorHolderPhone;

/** Keep the caret in the edited mask slot, including edits in the middle. */
export function formatVisitorHolderPhoneEdit(
  raw: string,
  countryIso: string,
  selectionStart = raw.length,
  selectionEnd = selectionStart
): { value: string; start: number; end: number } {
  const config = getVisitorHolderPhoneMask(countryIso);
  const value = formatVisitorHolderPhone(raw, countryIso);
  const digits = normalizeVisitorHolderPhoneDigits(raw);
  const marked = raw.trimStart().startsWith("+");
  const international00 = /^00/.test(raw.trimStart());
  const fullUnmarked =
    config.prefixDigits &&
    digits.startsWith(config.prefixDigits) &&
    digits.length === config.prefixDigits.length + config.nationalDigitCount;
  const position = (offset: number) => {
    let count = normalizeVisitorHolderPhoneDigits(
      raw.slice(0, Math.max(0, offset))
    ).length;
    if (international00) count = Math.max(0, count - 2);
    else if (!marked && !fullUnmarked) count += config.prefixDigits.length;
    let seen = 0;
    for (let index = 0; index < value.length; index++) {
      if (/\d/.test(value[index])) seen++;
      if (seen >= count) return Math.max(config.prefix.length, index + 1);
    }
    return value.length;
  };
  return {
    value,
    start: Math.min(value.length, position(selectionStart)),
    end: Math.min(value.length, position(selectionEnd)),
  };
}
