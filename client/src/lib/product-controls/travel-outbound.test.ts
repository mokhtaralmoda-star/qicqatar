import { describe, expect, it } from "vitest";
import pages from "../original-flow-pages.json";
import {
  ageOn,
  emailErrors,
  formatOutboundDate,
  formatOutboundPrice,
  holderAgeError,
  holderRows,
  maskOutboundDate,
  outboundNationalities,
  outboundPageForRoute,
  outboundPlanPrice,
  outboundRelations,
  outboundSession,
  outboundTravelersCopy,
  outboundTripDays,
  parseOutboundDate,
  qidErrors,
  relationDisplay,
  resetTravelOutboundSession,
  travelerAgeError,
  addYearsIso,
  calendarCellState,
  calendarMonthCells,
  calendarMonthName,
  calendarYears,
  formatQuotePrice,
  quoteDestination,
  quoteHolderRows,
  quoteLoaderText,
  quotePeople,
  quotePeriod,
  quotePlanName,
  quoteTotals,
  quoteTravelerRows,
  quoteWinterPrice,
} from "./travel-outbound";
import { travelSummaryDestination } from "./travel";

describe("travel outbound routes", () => {
  it("recognises the observed outbound order", () => {
    expect(
      outboundPageForRoute("/ar/travel-insurance/outbound/contacts?x=1")
    ).toBe("contacts");
    expect(outboundPageForRoute("travel-insurance/outbound/select-plans")).toBe(
      "select-plans"
    );
    expect(
      outboundPageForRoute("/en/travel-insurance/outbound/personal-information")
    ).toBe("personal-information");
    expect(
      outboundPageForRoute("/en/travel-insurance/outbound/insured-travelers/")
    ).toBe("insured-travelers");
    expect(
      outboundPageForRoute(
        "/ar/travel-insurance/outbound/quote?tripType=single"
      )
    ).toBe("quote");
    expect(outboundPageForRoute("/en/travel-insurance")).toBeNull();
  });

  it("chains contacts -> select-plans -> personal-information -> insured-travelers -> quote", () => {
    type Entry = {
      productId: string;
      locale: string;
      route: string;
      nextRoute?: string;
      previousRoute?: string;
    };
    const list = (pages as unknown as { captures: Entry[] }).captures;
    for (const locale of ["ar", "en"]) {
      const find = (route: string) =>
        list.find(
          entry =>
            entry.productId === "travel" &&
            entry.locale === locale &&
            entry.route === `travel-insurance/outbound/${route}`
        );
      expect(find("contacts")?.nextRoute).toBe(
        "travel-insurance/outbound/select-plans"
      );
      expect(find("select-plans")?.nextRoute).toBe(
        "travel-insurance/outbound/personal-information"
      );
      expect(find("personal-information")?.nextRoute).toBe(
        "travel-insurance/outbound/insured-travelers"
      );
      expect(find("insured-travelers")?.previousRoute).toBe(
        "travel-insurance/outbound/personal-information"
      );
      expect(find("insured-travelers")?.nextRoute).toBe(
        "travel-insurance/outbound/quote"
      );
      expect(find("quote")?.previousRoute).toBe(
        "travel-insurance/outbound/insured-travelers"
      );
    }
  });
});

describe("travel outbound copy", () => {
  it("formats source dates and summary", () => {
    expect(formatOutboundDate("ar", "2026-12-20")).toBe("\u200f20 ديسمبر 2026");
    expect(formatOutboundDate("en", "1990-01-01")).toBe("1 Jan 1990");
    expect(travelSummaryDestination("en", "worldwide-all")).toBe("Worldwide");
    expect(travelSummaryDestination("ar", "worldwide-all")).toBe(
      "جميع دول العالم"
    );
    expect(outboundTravelersCopy("ar", 1)).toBe("1 مسافر واحد");
    expect(outboundTravelersCopy("ar", 2)).toBe("2 مسافران");
    expect(outboundTravelersCopy("ar", 7)).toBe("7 مسافراً");
    expect(outboundTravelersCopy("en", 1)).toBe("1 traveler");
    expect(outboundTravelersCopy("en", 3)).toBe("3 travelers");
  });

  it("anchors local prices on the observed 12-day source prices", () => {
    const days = outboundTripDays("2026-12-20", "2026-12-31");
    expect(days).toBe(12);
    expect(outboundPlanPrice("worldwide", days, 1)).toBe(168);
    expect(outboundPlanPrice("worldwideexcl", days, 1)).toBe(115);
    expect(outboundPlanPrice("worldwide", days, 3)).toBe(504);
    expect(outboundPlanPrice("worldwide", 30, 1)).toBeGreaterThan(168);
    expect(formatOutboundPrice("ar", 168)).toBe("168 ر.ق");
    expect(formatOutboundPrice("en", 1168)).toBe("QAR 1,168");
  });
});

describe("travel outbound fields", () => {
  it("masks and parses DD/MM/YYYY like the source", () => {
    expect(maskOutboundDate("0101")).toBe("01/01/");
    expect(maskOutboundDate("01/01", true)).toBe("01/01");
    expect(maskOutboundDate("01011990")).toBe("01/01/1990");
    expect(maskOutboundDate("٠١٠١١٩٩٠")).toBe("01/01/1990");
    expect(parseOutboundDate("01/01/1990")).toBe("1990-01-01");
    expect(parseOutboundDate("31/02/1990")).toBeNull();
    expect(parseOutboundDate("01/01/")).toBeNull();
  });

  it("applies the outbound age and QID rules", () => {
    const today = "2026-11-27";
    expect(ageOn("2008-11-28", today)).toBe(17);
    expect(holderAgeError("ar", "2020-01-01", today)).toBe(
      "التغطية متاحة فقط للبالغين الذين تبلغ أعمارهم 18 عاماً أو أكثر"
    );
    expect(holderAgeError("en", "1950-01-01", today)).toBe(
      "Coverage is available only for adults under 70"
    );
    expect(holderAgeError("en", "1990-01-01", today)).toBeNull();
    expect(travelerAgeError("en", "2020-01-01", today)).toBeNull();
    expect(qidErrors("ar", "123")).toEqual([
      "يجب أن يتكون من 11 رقم",
      "يجب أن يبدأ بالرقم 2 أو 3",
    ]);
    expect(qidErrors("en", "")).toEqual(["Fill in the field"]);
    expect(qidErrors("en", "28812345678")).toEqual([]);
    expect(emailErrors("en", "bad")).toEqual([
      "Enter an email in the format example@domain.com",
    ]);
    expect(emailErrors("ar", "a@b.co")).toEqual([]);
  });

  it("orders holder nationalities with the popular six first", () => {
    const ar = outboundNationalities("ar", true)
      .slice(0, 6)
      .map(item => item.label);
    expect(ar).toEqual([
      "الفلبين",
      "الهند",
      "قطر",
      "بريطانيا",
      "لبنان",
      "باكستان",
    ]);
    expect(outboundNationalities("en", false)).toHaveLength(196);
    expect(outboundNationalities("en", true)).toHaveLength(196);
    expect(outboundRelations("ar")).toHaveLength(13);
    const code = outboundRelations("en")[0].code;
    const label = relationDisplay("en", code);
    expect(label.slice(1)).toBe(label.slice(1).toLowerCase());
  });

  it("builds holder rows and drops empty values", () => {
    const qatar = outboundNationalities("en", true)[2];
    const rows = holderRows(
      "en",
      {
        firstName: "A",
        lastName: "B",
        dob: "1990-01-01",
        gender: "2",
        qid: "28812345678",
        qidExpiry: "2030-01-01",
        nationalityCode: qatar.code,
        passport: "P1",
      },
      "",
      "55123456"
    );
    expect(rows.map(row => row.title)).toEqual([
      "Date of birth",
      "Gender",
      "QID expiry date",
      "Nationality",
      "Passport number",
      "Mobile number",
    ]);
    expect(rows[1].value).toBe("Female");
    expect(rows.at(-1)).toEqual({
      title: "Mobile number",
      value: "+974 5512 3456",
      ltr: true,
    });
  });

  it("keeps the session in RAM and resets on locale change", () => {
    resetTravelOutboundSession();
    const ar = outboundSession("ar");
    ar.email = "a@b.co";
    expect(outboundSession("ar").email).toBe("a@b.co");
    expect(outboundSession("en").email).toBe("");
    resetTravelOutboundSession();
  });
});

describe("outbound calendar menu (source vue-datepicker)", () => {
  it("renders six Sunday-first weeks", () => {
    const cells = calendarMonthCells(1991, 0);
    expect(cells).toHaveLength(42);
    expect(cells[0]).toBe("1990-12-30");
    expect(cells[2]).toBe("1991-01-01");
    expect(cells[41]).toBe("1991-02-09");
    expect(calendarMonthCells(2023, 9)[0]).toBe("2023-10-01");
  });

  it("uses the source cell classes", () => {
    const range = { min: "2026-11-26", max: "2096-11-26" };
    const today = "2026-11-26";
    expect(calendarCellState("2026-11-01", 10, range, null, today)).toEqual({
      inMonth: true,
      disabled: true,
      active: false,
      inner: "dp__cell_inner dp__cell_disabled dp--past",
    });
    expect(calendarCellState("2026-11-26", 10, range, null, today).inner).toBe(
      "dp__cell_inner dp__pointer dp__date_hover"
    );
    expect(calendarCellState("2026-11-27", 10, range, null, today).inner).toBe(
      "dp__cell_inner dp__pointer dp--future dp__date_hover"
    );
    expect(calendarCellState("2026-12-01", 10, range, null, today).inner).toBe(
      "dp__cell_inner"
    );
    const dob = { min: "1956-11-26", max: "2008-11-26" };
    expect(
      calendarCellState("1990-04-15", 3, dob, "1990-04-15", today)
    ).toMatchObject({
      active: true,
      inner: "dp__cell_inner dp__pointer dp--past dp__active_date",
    });
  });

  it("lists the source year ranges and month names", () => {
    const today = "2026-11-26";
    const holder = calendarYears({
      min: addYearsIso(today, -70),
      max: addYearsIso(today, -18),
    });
    expect(holder[0]).toBe(1956);
    expect(holder.at(-1)).toBe(2008);
    const expiry = calendarYears({ min: today, max: addYearsIso(today, 70) });
    expect(expiry).toHaveLength(71);
    expect(expiry.at(-1)).toBe(2096);
    expect(calendarMonthName("ar", 0)).toBe("يناير");
    expect(calendarMonthName("en", 8)).toBe("September");
  });
});

describe("travel outbound quote", () => {
  it("uses the source loader texts in order", () => {
    expect(quoteLoaderText("ar", 0)).toBe("جاري تجهيز جميع مستلزمات السفر...");
    expect(quoteLoaderText("ar", 5000)).toBe("جاري إضافة بعض الأمور لراحتك...");
    expect(quoteLoaderText("en", 10000)).toBe(
      "A little longer than expected, but the suitcase is almost ready…"
    );
  });
  it("formats plan, destination, period, people and prices like the source", () => {
    expect(quotePlanName("ar", "worldwideexcl")).toBe("تغطية متكاملة");
    expect(quotePlanName("en", "worldwide")).toBe(
      "Total protection\n+ USA & Canada"
    );
    expect(quoteDestination("ar", "worldwide")).toBe("جميع دول العالم");
    expect(quoteDestination("en", "gcc")).toBe("GCC");
    expect(quoteDestination("ar", null)).toBe("");
    expect(
      quotePeriod("ar", {
        tripType: "single",
        departure: "2026-12-20",
        returnDate: "2026-12-31",
      })
    ).toBe("\u200f20 ديسمبر 2026 - \u200f31 ديسمبر 2026");
    expect(
      quotePeriod("en", {
        tripType: "multi",
        departure: "2026-12-20",
        returnDate: null,
      })
    ).toBe("20 Dec 2026 - 19 Dec 2027");
    expect(quotePeople("ar", 2)).toBe("شخصان 2");
    expect(quotePeople("ar", 3)).toBe("أشخاص 3");
    expect(quotePeople("en", 2)).toBe("2 people");
    expect(formatQuotePrice("ar", 336)).toBe("ر.ق\u200e 336");
    expect(formatQuotePrice("en", 1336)).toBe("QAR 1,336");
    expect(quoteWinterPrice(12)).toBe(180);
    expect(quoteTotals(168, 180, [true])).toEqual({ addons: 180, total: 348 });
    expect(quoteTotals(336, 180, [false, false])).toEqual({
      addons: 0,
      total: 336,
    });
  });
  it("lists the source quote rows in order", () => {
    const holder = {
      firstName: "A",
      lastName: "B",
      dob: "1990-01-01",
      gender: "1" as const,
      qid: "21111111111",
      qidExpiry: "2029-01-01",
      nationalityCode: outboundNationalities("ar", false)[0].code,
      passport: "P1",
    };
    expect(
      quoteHolderRows("ar", holder, "a@b.co", "33333333").map(r => r.title)
    ).toEqual([
      "تاريخ الميلاد",
      "ملصق",
      "رقم البطاقة القطرية",
      "تاريخ صلاحية البطاقة القطرية",
      "الجنسية",
      "رقم جواز السفر",
      "البريد الإلكتروني",
      "رقم الجوال",
    ]);
    expect(
      quoteTravelerRows("en", {
        id: 1,
        relationCode: outboundRelations("en")[0].code,
        firstName: "C",
        lastName: "D",
        dob: "2015-01-01",
        nationalityCode: holder.nationalityCode,
        passport: "P2",
      }).map(r => r.title)
    ).toEqual(["Date of birth", "Nationality", "Passport number"]);
  });
});
