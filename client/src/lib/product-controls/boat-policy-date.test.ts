import { describe, expect, it } from "vitest";
import {
  BOAT_POLICY_DATE_NATIVE_FRAGMENTS,
  BOAT_POLICY_DATE_SOURCE_CSS,
  boatPolicyAddCalendarDays,
  boatPolicyCalendarDays,
  boatPolicyCalendarWeeks,
  boatPolicyCalendarWidth,
  boatPolicyDateBounds,
  boatPolicyIsoToLocalDate,
  boatPolicyLocalDateToIso,
  boatPolicyWeekdayLabels,
  renderBoatPolicyDateMarkup,
} from "./boat-policy-date";

describe("native v55 boat policy-date calendar", () => {
  it("keeps ISO dates in local calendar time without UTC rollover", () => {
    const local = boatPolicyIsoToLocalDate("2026-11-23");
    expect(local).not.toBeNull();
    expect(boatPolicyLocalDateToIso(local as Date)).toBe("2026-11-23");
    expect(boatPolicyIsoToLocalDate("2026-02-30")).toBeNull();
    expect(boatPolicyIsoToLocalDate("2026-2-03")).toBeNull();
  });

  it("uses today through today plus 60 local calendar days", () => {
    const now = new Date(2026, 10, 23, 23, 59, 59, 999);
    expect(boatPolicyDateBounds(now)).toEqual({
      minDate: "2026-11-23",
      maxDate: "2027-01-22",
    });
    expect(boatPolicyAddCalendarDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("keeps the source first-day-of-week numbering Sunday through Saturday", () => {
    const weeks = boatPolicyCalendarWeeks(2026, 10, {
      minDate: "2026-11-23",
      maxDate: "2027-01-22",
      selectedDate: "2026-11-23",
      today: "2026-11-23",
    });
    expect(weeks).toHaveLength(5);
    expect(weeks[0][0]).toMatchObject({
      iso: "2026-11-01",
      weekday: 0,
      inCurrentMonth: true,
    });
    expect(weeks[0]).toHaveLength(7);
    expect(weeks.flat().find(day => day.iso === "2026-11-23")).toMatchObject({
      selectable: true,
      selected: true,
      currentday: true,
    });
  });

  it("trims only full leading/trailing weeks while retaining a 7-column grid", () => {
    const weeks = boatPolicyCalendarWeeks(2026, 4, {
      minDate: "2026-04-01",
      maxDate: "2026-06-30",
      today: "2026-04-01",
    });
    expect(weeks).toHaveLength(6);
    expect(weeks.every(week => week.length === 7)).toBe(true);
    expect(weeks[0][0].iso).toBe("2026-04-26");
    expect(weeks.at(-1)?.at(-1)?.iso).toBe("2026-06-06");
  });

  it("disables dates outside the exact source bounds", () => {
    const november = boatPolicyCalendarDays(2026, 10, {
      minDate: "2026-11-23",
      maxDate: "2027-01-22",
      today: "2026-11-23",
    });
    const january = boatPolicyCalendarDays(2027, 0, {
      minDate: "2026-11-23",
      maxDate: "2027-01-22",
      today: "2026-11-23",
    });
    expect(november.find(day => day.iso === "2026-11-22")?.disabled).toBe(true);
    expect(november.find(day => day.iso === "2026-11-23")?.disabled).toBe(
      false
    );
    expect(january.find(day => day.iso === "2027-01-22")?.disabled).toBe(false);
    expect(january.find(day => day.iso === "2027-01-23")?.disabled).toBe(true);
  });

  it("uses source desktop/mobile day widths", () => {
    expect(boatPolicyCalendarWidth(1280)).toBe(50);
    expect(boatPolicyCalendarWidth(550)).toBe(44);
    expect(boatPolicyCalendarWidth(375)).toBe(44);
  });

  it("generates locale weekday labels in source Sunday-first order", () => {
    const english = boatPolicyWeekdayLabels("en");
    const arabic = boatPolicyWeekdayLabels("ar");
    expect(english).toHaveLength(7);
    expect(english[0]).toMatch(/Sun/i);
    expect(english[6]).toMatch(/Sat/i);
    expect(arabic).toHaveLength(7);
    expect(arabic[0]).toContain("أحد");
    expect(arabic).not.toEqual(english);
  });

  it("publishes the exact locale fragment shape and source-shaped markup", () => {
    expect(BOAT_POLICY_DATE_NATIVE_FRAGMENTS.ar.header.text).toBe(
      "حدد تاريخ بدء التأمين"
    );
    expect(BOAT_POLICY_DATE_NATIVE_FRAGMENTS.en.header.text).toBe(
      "Select Policy Start Date"
    );
    expect(BOAT_POLICY_DATE_NATIVE_FRAGMENTS.ar.calendar.firstDayOfWeek).toBe(
      1
    );
    expect(BOAT_POLICY_DATE_NATIVE_FRAGMENTS.en.calendar.masks).toEqual({
      input: "D MMM YYYY",
      weekdays: "WWW",
    });

    const markup = renderBoatPolicyDateMarkup("en", {
      minDate: "2026-11-23",
      maxDate: "2027-01-22",
      selectedDate: "2026-11-23",
      today: "2026-11-23",
      viewDate: "2026-11-23",
    });
    expect(markup).toContain('class="annual_calendar start_date"');
    expect(markup).toContain(
      'class="calendar-container" style="position: relative"'
    );
    expect(markup).toContain('class="vc-pane-container"');
    expect(markup).toContain('class="vc-highlights"');
    expect(markup).toContain('class="vc-day-content vc-focusable is-disabled"');
    expect(markup).toContain("data-local-boat-calendar-proceed");
    expect(markup).toContain(">Proceed <svg");
    expect(markup).toContain(
      BOAT_POLICY_DATE_NATIVE_FRAGMENTS.en.calendar.navigation.previousClassName
    );
    expect(markup).toContain(
      BOAT_POLICY_DATE_NATIVE_FRAGMENTS.en.calendar.navigation.nextClassName
    );
    expect(markup).not.toMatch(/<form|type="date"|calendarInp/);
  });

  it("returns only source calendar declarations for parent scoping", () => {
    expect(BOAT_POLICY_DATE_SOURCE_CSS).toContain(
      ".annual_calendar .calendar-container"
    );
    expect(BOAT_POLICY_DATE_SOURCE_CSS).toContain(
      ".start_date .vc-highlights+.vc-focusable"
    );
    expect(BOAT_POLICY_DATE_SOURCE_CSS).toContain(
      ".rtl .vc-container.vc-is-expanded"
    );
    expect(BOAT_POLICY_DATE_SOURCE_CSS).toContain("@media(max-width:550px)");
    expect(BOAT_POLICY_DATE_SOURCE_CSS).not.toContain("static.qic.online");
  });
});
