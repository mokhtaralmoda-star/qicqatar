import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  SCHOOL_DATE_FIELDS,
  SCHOOL_PORTAL_MESSAGES,
  SCHOOL_REQUIRED_VALIDATION_MESSAGES,
  SCHOOL_REQUIRED_VALIDATION_MESSAGES_AR,
  schoolBackPath,
  schoolCalendarDays,
  schoolDateBounds,
  schoolDateError,
  schoolQidError,
  schoolDisplayDateToIso,
  schoolIsoToDisplayDate,
  schoolQuerySuffix,
  schoolValidationMessages,
} from "./school";

describe("school source-local adapter helpers", () => {
  it("preserves only the source continuation keys", () => {
    expect(
      schoolQuerySuffix(
        "?typeOfSchooling=01&instituteName=Example%20school&sumInsured=30000&policyFromDate=2026-12-02T00%3A00%3A00.000Z&parentName=private&phone=%2B97412345678"
      )
    ).toBe(
      "?typeOfSchooling=01&instituteName=Example+school&sumInsured=30000&policyFromDate=2026-12-02T00%3A00%3A00.000Z"
    );
    expect(schoolBackPath("en", "?phone=private&sumInsured=45000")).toBe(
      "/en/school-fees/about?sumInsured=45000"
    );
  });

  it("parses and formats the source DD/MM/YYYY text shape without rollover", () => {
    expect(schoolDisplayDateToIso("02/12/2026")).toBe("2026-12-02");
    expect(schoolDisplayDateToIso("31/02/2026")).toBeNull();
    expect(schoolDisplayDateToIso("2/12/2026")).toBeNull();
    expect(schoolIsoToDisplayDate("2026-12-02")).toBe("02/12/2026");
    expect(schoolIsoToDisplayDate("2026-2-02")).toBeNull();
  });

  it("uses the source calendar's current-day lower bound and 2030 upper bound", () => {
    const days = schoolCalendarDays(2026, 10, "2026-11-18", "2030-12-31");
    const first = days.find(day => day.iso === "2026-11-17");
    const current = days.find(day => day.iso === "2026-11-18");
    const last = days.find(day => day.iso === "2026-11-30");
    expect(first?.selectable).toBe(false);
    expect(current).toMatchObject({ selectable: true, today: true, day: 18 });
    expect(last?.selectable).toBe(true);
    expect(
      schoolCalendarDays(2031, 0, "2026-11-18", "2030-12-31")[0]?.selectable
    ).toBe(false);
  });

  it("keeps the exact captured empty personal-details messages", () => {
    expect(SCHOOL_REQUIRED_VALIDATION_MESSAGES).toEqual([
      "Fill in the field",
      "Fill in the field",
      "Fill in the field",
      "Fill in the field",
      "Fill in the field",
      "Fill in the field",
      "Fill in the field",
      "Invalid format",
      "Fill in the field",
    ]);
  });

  it("uses only published portal Arabic values for the generic school controls", () => {
    expect(SCHOOL_PORTAL_MESSAGES.ar).toMatchObject({
      back: "عودة",
      personalDetails: "المعلومات الشخصية",
      contactDetails: "بيانات التواصل",
      dateOfBirth: "تاريخ الميلاد",
      qid: "رقم البطاقة القطرية",
      email: "البريد الإلكتروني",
      continue: "متابعة",
      fillField: "املأ الحقل",
    });
    expect(SCHOOL_PORTAL_MESSAGES.ar.invalidPhone).toBe("Invalid format");
    expect(schoolValidationMessages("ar")).toBe(
      SCHOOL_REQUIRED_VALIDATION_MESSAGES_AR
    );
    expect(schoolValidationMessages("en")).toBe(
      SCHOOL_REQUIRED_VALIDATION_MESSAGES
    );
  });

  it("keeps the captured EN personal-details shell, phone mask and enabled Continue", () => {
    const read = (path: string) =>
      readFileSync(new URL(path, import.meta.url), "utf8");
    const adapter = read("./school.ts");
    const template = read("../original-flows/school/en-personal-details.html");
    for (const label of [
      "> Back</button>",
      "Parent’s date of birth",
      "Child’s date of birth",
    ])
      expect(template).toContain(label);
    expect(adapter).toContain('if (locale === "en") return;');
    expect(adapter).toContain("installHomePhoneInput(phoneInput");
    expect(adapter).toContain(
      'phoneInput?.removeAttribute("data-local-phone")'
    );
    expect(adapter).toContain('isCompleteProductPhone("school"');
    expect(adapter).not.toContain(
      'control.setAttribute("data-local-phone", "true")'
    );
    expect(adapter).not.toContain('gate.setAttribute("aria-disabled", "true")');
  });

  it("uses the source CalendarQC bounds, start dates and footers", () => {
    const now = new Date(2026, 10, 24);
    const iso = (d: Date) =>
      `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const parent = schoolDateBounds("parentDob", now);
    expect([iso(parent.min), iso(parent.max), iso(parent.start)]).toEqual([
      "1966-11-24",
      "2008-11-24",
      "1991-1-1",
    ]);
    const child = schoolDateBounds("childDob", now);
    expect([iso(child.min), iso(child.max), iso(child.start)]).toEqual([
      "2001-11-24",
      "2023-11-24",
      "2010-1-1",
    ]);
    const expiry = schoolDateBounds("qidExpiry", now);
    expect([iso(expiry.min), iso(expiry.max)]).toEqual([
      "2026-11-24",
      "2031-12-31",
    ]);
    expect(SCHOOL_DATE_FIELDS.parentDob.footer).toBe(
      "Age must be between 18 and 60"
    );
    expect(SCHOOL_DATE_FIELDS.childDob.footer).toBe(
      "Age must be between 3 and 25"
    );
    expect(SCHOOL_DATE_FIELDS.qidExpiry.footer).toBeUndefined();
  });

  it("validates dates with the source required and age rules", () => {
    const now = new Date(2026, 10, 24);
    expect(schoolDateError("parentDob", "", "en", now)).toBe(
      "Fill in the field"
    );
    expect(schoolDateError("parentDob", "15/01/1991", "en", now)).toBe("");
    expect(schoolDateError("parentDob", "01/01/2010", "en", now)).toBe(
      "Age must be between 18 and 60"
    );
    expect(schoolDateError("childDob", "01/01/2025", "en", now)).toBe(
      "Age must be between 3 and 25"
    );
    expect(schoolDateError("childDob", "01/01/2012", "en", now)).toBe("");
    expect(schoolDateError("qidExpiry", "23/11/2026", "en", now)).toBe(
      "Fill in the field"
    );
    expect(schoolDateError("qidExpiry", "24/11/2026", "en", now)).toBe("");
    expect(schoolDateError("childDob", "", "ar", now)).toBe("املأ الحقل");
  });

  it("enables the date pickers and the source 11-character QID input", () => {
    const adapter = readFileSync(
      new URL("./school.ts", import.meta.url),
      "utf8"
    );
    const sensitive = adapter.slice(
      adapter.indexOf("const schoolSensitiveSelectors"),
      adapter.indexOf('].join(",");')
    );
    expect(sensitive).not.toContain("personal-details-qatar-id-input");
    expect(sensitive).toContain('input[type="password"]');
    expect(adapter).toContain("qidInput.maxLength = 11");
    expect(sensitive).not.toContain("date-of-birth");
    expect(sensitive).not.toContain("expiry-date");
    expect(adapter).toContain("installLifeClassicDatepicker(root, input");
  });

  it("validates the QID number with the source qatarIdValidator order", () => {
    expect(schoolQidError("", "en")).toBe("Fill in the field");
    expect(schoolQidError("2841234", "en")).toBe(
      "It has to consist of 11 digits"
    );
    expect(schoolQidError("18412345678", "en")).toBe(
      "It has to start with 2 or 3 and the last five digits can't be with 0"
    );
    expect(schoolQidError("28412300000", "en")).toBe(
      "It has to start with 2 or 3 and the last five digits can't be with 0"
    );
    expect(schoolQidError("28412345678", "en")).toBe("");
    expect(schoolQidError("31234567891", "ar")).toBe("");
    expect(schoolQidError("123", "ar")).toBe("يجب أن يتكون من 11 رقم");
  });
});
