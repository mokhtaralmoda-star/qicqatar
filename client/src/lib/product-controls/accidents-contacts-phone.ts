import {
  AsYouType,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
  type MetadataJson,
} from "libphonenumber-js/core";
// Vite statically imports these inert JSON literals; no captured source bundle is
// loaded or executed at runtime.
import sourceMetadataJson from "./accidents-contacts-phone-metadata.json";
import sourceExamplesJson from "./accidents-contacts-phone-examples.json";
import sourceDialCodesJson from "./accidents-contacts-phone-dial-codes.json";

/** The source phone component's edit result shape. */
export type AccidentsContactsPhoneEdit = {
  value: string;
  caret: number;
};

/**
 * The exact v4 metadata object statically extracted from source module 98951.
 * It is intentionally not package-current metadata: the captured source
 * parser's metadata is part of this helper's behavior contract.
 */
export const accidentsContactsPhoneMetadata =
  sourceMetadataJson as MetadataJson;

/** The exact inert phone-example object statically extracted from module 86359. */
export const accidentsContactsPhoneExamples = sourceExamplesJson as Record<
  string,
  string
>;

/** The exact rendered-country catalog dial codes, including NANP prefixes. */
export const accidentsContactsPhoneDialCodes = sourceDialCodesJson as Record<
  string,
  string
>;

const DEFAULT_COUNTRY = "QA";
const FOUR_DIGIT_DIAL_CODE_LENGTH = 4;

type PhoneCountry = CountryCode;

function countryKey(countryIso: string | undefined): string {
  return (countryIso || DEFAULT_COUNTRY).trim().toUpperCase();
}

function supportedCountry(countryIso: string | undefined): PhoneCountry | null {
  const key = countryKey(countryIso);
  return key in accidentsContactsPhoneMetadata.countries
    ? (key as PhoneCountry)
    : null;
}

/** Normalize ASCII, Arabic-Indic, and Persian digits, dropping other input. */
export function accidentsContactsNormalizeDigits(value: string): string {
  let normalized = "";
  for (const character of value) {
    const code = character.codePointAt(0) ?? -1;
    if (code >= 0x0660 && code <= 0x0669) {
      normalized += String(code - 0x0660);
    } else if (code >= 0x06f0 && code <= 0x06f9) {
      normalized += String(code - 0x06f0);
    } else if (code >= 0x30 && code <= 0x39) {
      normalized += character;
    }
  }
  return normalized;
}

function sourceDialCode(
  countryIso: string | undefined,
  explicitDialCode?: string
): string {
  const explicit = explicitDialCode
    ? accidentsContactsNormalizeDigits(explicitDialCode)
    : "";
  return (
    explicit || accidentsContactsPhoneDialCodes[countryKey(countryIso)] || ""
  );
}

function sourceExample(countryIso: string | undefined): string | null {
  const example = accidentsContactsPhoneExamples[countryKey(countryIso)];
  return typeof example === "string" && example.length > 0 ? example : null;
}

function sourceFormattedExample(countryIso: string | undefined): string {
  const country = supportedCountry(countryIso);
  const example = sourceExample(countryIso);
  if (!country || !example) return "";

  const formatted = new AsYouType(
    country,
    accidentsContactsPhoneMetadata
  ).input(example);
  // BaseInputPhone treats a rendered four-digit catalog dial code (for
  // example AG +1268) as a prefix outside InputTel and slices the source
  // AsYouType example at the exact captured index.
  return sourceDialCode(countryIso).length === FOUR_DIGIT_DIAL_CODE_LENGTH
    ? formatted.slice(6)
    : formatted;
}

function sourceMask(countryIso: string | undefined): string {
  return sourceFormattedExample(countryIso).replace(/[0-9]/g, "#");
}

function applySourceMask(digits: string, mask: string): string {
  if (!digits || !mask) return "";

  let output = "";
  let digitIndex = 0;
  for (const character of mask) {
    if (character === "#") {
      if (digitIndex >= digits.length) break;
      output += digits[digitIndex++];
    } else if (digitIndex > 0 || (digitIndex === 0 && digits.length > 0)) {
      // v-mask literals are emitted only after input has entered the mask.
      output += character;
    }
  }

  // Do not leave a literal separator hanging after the last entered digit.
  return output.replace(/[^0-9]+$/g, "");
}

/**
 * Format a national phone-input value using the source example-derived mask.
 * The country calling code is intentionally not removed here: the captured
 * component keeps it in the readonly country selector, outside InputTel.
 */
export function accidentsContactsPhoneFormat(
  value: string,
  countryIso = DEFAULT_COUNTRY
): string {
  const mask = sourceMask(countryIso);
  if (!mask) return "";
  const capacity = (mask.match(/#/g) || []).length;
  const digits = accidentsContactsNormalizeDigits(value).slice(0, capacity);
  return applySourceMask(digits, mask);
}

/** Return the source placeholder (`0` for every source mask digit). */
export function accidentsContactsPhonePlaceholder(
  countryIso = DEFAULT_COUNTRY
): string {
  return sourceFormattedExample(countryIso).replace(/[0-9]/g, "0");
}

function expectedE164Length(country: PhoneCountry): number | null {
  const example = sourceExample(country);
  if (!example) return null;
  try {
    return (
      getCountryCallingCode(country, accidentsContactsPhoneMetadata).length +
      example.length
    );
  } catch {
    return null;
  }
}

/**
 * Match BaseInputPhone's length predicate, not libphonenumber's validity
 * predicate. For four-digit rendered dial codes the source concatenates the
 * exact catalog prefix and phoneInput before measuring length.
 */
export function accidentsContactsPhoneValid(
  value: string,
  countryIso = DEFAULT_COUNTRY,
  dialCode?: string
): boolean {
  const country = supportedCountry(countryIso);
  const exampleLength = country ? expectedE164Length(country) : null;
  if (!country || exampleLength === null) return false;

  const compact = accidentsContactsNormalizeDigits(value);
  if (!compact) return false;

  const renderedDialCode = sourceDialCode(countryIso, dialCode);
  if (renderedDialCode.length === FOUR_DIGIT_DIAL_CODE_LENGTH) {
    return `${renderedDialCode}${compact}`.length === exampleLength;
  }

  try {
    // Keep a leading international '+' for the source parser. Formatting and
    // editing deliberately do not strip a calling-code prefix, but the
    // source parser itself accepts a selected country's full E.164 paste.
    const parserValue = value
      .replace(/[\u0660-\u0669]/g, character =>
        String(character.charCodeAt(0) - 0x0660)
      )
      .replace(/[\u06f0-\u06f9]/g, character =>
        String(character.charCodeAt(0) - 0x06f0)
      );
    const parsed = parsePhoneNumberFromString(
      parserValue,
      country,
      accidentsContactsPhoneMetadata
    );
    return parsed
      ? parsed.number.replace(/^\+/, "").length === exampleLength
      : false;
  } catch {
    return false;
  }
}

/**
 * Optional visual-state predicate for callers that need libphonenumber's
 * parser validity. This is intentionally separate from phoneValid above:
 * source form submission uses only isValidLength.
 */
export function accidentsContactsPhoneSourceValid(
  value: string,
  countryIso = DEFAULT_COUNTRY
): boolean {
  const country = supportedCountry(countryIso);
  if (!country || !value) return false;
  const parserValue = value
    .replace(/[\u0660-\u0669]/g, character =>
      String(character.charCodeAt(0) - 0x0660)
    )
    .replace(/[\u06f0-\u06f9]/g, character =>
      String(character.charCodeAt(0) - 0x06f0)
    );
  try {
    return (
      parsePhoneNumberFromString(
        parserValue,
        country,
        accidentsContactsPhoneMetadata
      )?.isValid() ?? false
    );
  } catch {
    return false;
  }
}

/**
 * Apply the same static mask while retaining a digit-count-based caret. The
 * source delegates full selection behavior to v-mask; this helper only keeps
 * the deterministic prefix relationship needed by the page controller.
 */
export function accidentsContactsPhoneEdit(
  rawValue: string,
  rawCaret: number,
  countryIso = DEFAULT_COUNTRY
): AccidentsContactsPhoneEdit {
  const safeCaret = Math.max(
    0,
    Math.min(rawValue.length, Math.trunc(rawCaret))
  );
  const prefixDigits = accidentsContactsNormalizeDigits(
    rawValue.slice(0, safeCaret)
  );
  const digits = accidentsContactsNormalizeDigits(rawValue);
  const value = accidentsContactsPhoneFormat(digits, countryIso);
  const caret = Math.min(
    value.length,
    accidentsContactsPhoneFormat(prefixDigits, countryIso).length
  );
  return { value, caret };
}

/** Generic aliases for parent wiring. */
export const format = accidentsContactsPhoneFormat;
export const placeholder = accidentsContactsPhonePlaceholder;
export const validity = accidentsContactsPhoneValid;
export const sourceValid = accidentsContactsPhoneSourceValid;
export const edit = accidentsContactsPhoneEdit;

/** Additional explicit names for callers that prefer verb-oriented exports. */
export const formatPhone = accidentsContactsPhoneFormat;
export const phonePlaceholder = accidentsContactsPhonePlaceholder;
export const phoneValidity = accidentsContactsPhoneValid;
export const editPhone = accidentsContactsPhoneEdit;
