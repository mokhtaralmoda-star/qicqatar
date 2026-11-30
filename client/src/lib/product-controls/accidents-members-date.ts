import type { AccidentsLocale } from "./accidents";
import {
  accidentsIdDateAllowed,
  accidentsIdDateFormat,
  installAccidentsIdDateControls,
  type AccidentsIdDateBounds,
  type AccidentsIdDateController,
} from "./accidents-id-date";

export type AccidentsMemberDateBounds = AccidentsIdDateBounds;
export type AccidentsMemberDateController = AccidentsIdDateController;

function localDate(year: number, month: number, day: number): Date {
  return new Date(year, month, day);
}

/** Native MemberForm DOB bounds: today minus 65 years through today, inclusive. */
export function accidentsMemberDateBounds(
  now = new Date()
): AccidentsMemberDateBounds {
  const min = localDate(now.getFullYear() - 65, now.getMonth(), now.getDate());
  const max = localDate(now.getFullYear(), now.getMonth(), now.getDate());
  return { min, max };
}

export function accidentsMemberDateYears(
  bounds: AccidentsMemberDateBounds
): number[] {
  return Array.from(
    { length: bounds.max.getFullYear() - bounds.min.getFullYear() + 1 },
    (_, index) => bounds.min.getFullYear() + index
  );
}

export function accidentsMemberDateAllowed(
  date: Date,
  bounds: AccidentsMemberDateBounds
): boolean {
  return accidentsIdDateAllowed(date, bounds);
}

export const accidentsMemberDateFormat = accidentsIdDateFormat;

export type AccidentsMemberDateControllerOptions = {
  locale: AccidentsLocale;
  initialValue?: Date | null;
  onSelect: (date: Date | null) => void;
};

/**
 * Install only the captured native desktop MemberForm DOB behavior. The
 * DatePicker is source desktop-only, including on phone widths; this adapter
 * owns only the field DOM and never performs validation, storage, network, or
 * member/QID service work.
 */
export function installAccidentsMemberDateControls(
  root: HTMLElement,
  options: AccidentsMemberDateControllerOptions
): AccidentsMemberDateController {
  const now = new Date();
  const bounds = accidentsMemberDateBounds(now);

  return installAccidentsIdDateControls(root, {
    locale: options.locale,
    onSelect: date => {
      options.onSelect(date);
      return true;
    },
    onHelp: () => undefined,
    scopeSelector: ".pab-members",
    fieldSelector: ".dob_select.datepicker",
    bounds,
    // MemberForm passes defaultDateToSet=today while value_ is blank, so the
    // initial calendar page is today but no date is selected or displayed.
    defaultDate: now,
    initialValue: options.initialValue,
    questionHelp: false,
    idPrefix: "accidents-member-date",
  });
}
