import { describe, expect, it, vi } from "vitest";
import {
  preserveVisitorQuery,
  validateVisitorPhone,
  visitorCoverageModalData,
  visitorFlowQueryKeys,
  visitorPhoneError,
} from "./visitors";

describe("visitor local controls", () => {
  it("enforces the published Qatar visitor mobile rule", () => {
    expect(validateVisitorPhone("")).toBe("empty");
    expect(validateVisitorPhone("974 3123 4567")).toBe("valid");
    expect(validateVisitorPhone("+974 7123 4567")).toBe("valid");
    expect(validateVisitorPhone("+974 4123 4567")).toBe("incomplete");
    expect(validateVisitorPhone("+974 3123 456")).toBe("incomplete");
  });

  it("keeps only the captured Arabic empty-phone copy", () => {
    expect(visitorPhoneError("ar", "empty")).toBe("أدخل رقم جوالك");
    expect(visitorPhoneError("en", "empty")).toBeNull();
    expect(visitorPhoneError("ar", "incomplete")).toBeNull();
  });

  it("preserves only source flow keys and excludes private values", () => {
    expect(visitorFlowQueryKeys).toEqual([
      "visitDate",
      "entryValue",
      "nationality",
    ]);
    expect(
      preserveVisitorQuery(
        "/en/visitors/travel-date#details",
        "visitDate=2026-12-02&entryValue=V30&nationality=356&phone=%2B97431234567&email=a%40b.test"
      )
    ).toBe(
      "/en/visitors/travel-date?visitDate=2026-12-02&entryValue=V30&nationality=356#details"
    );
    expect(
      preserveVisitorQuery(
        "/ar/visitors/travel-date?entryValue=V60",
        new URLSearchParams("visitDate=2026-11-18&name=private")
      )
    ).toBe("/ar/visitors/travel-date?entryValue=V60&visitDate=2026-11-18");
  });

  it("does not navigate or call a service from the pure query helper", () => {
    const navigate = vi.fn();
    const notice = vi.fn();
    expect(preserveVisitorQuery("/en/visitors", "phone=+97431234567")).toBe(
      "/en/visitors"
    );
    expect(navigate).not.toHaveBeenCalled();
    expect(notice).not.toHaveBeenCalled();
  });

  it("keeps captured coverage modal order and bilingual public values", () => {
    expect(
      visitorCoverageModalData.ar.health.sections[0].items.map(
        item => item.title
      )
    ).toEqual([
      "المساعدة الطبية الطارئة",
      "كوفيد-19",
      "الإعادة إلى الوطن",
      "التفاقم المفاجئ للأمراض المزمنة",
      "لا توجد فترة انتظار",
    ]);
    expect(
      visitorCoverageModalData.en.health.sections[0].items[0]
    ).toMatchObject({
      title: "Emergency medical assistance",
      payout: "QAR 35,000",
    });
    expect(
      visitorCoverageModalData.en.belongings.sections.map(
        section => section.title
      )
    ).toEqual(["Belongings", "Trip", "Extra health cover"]);
    expect(visitorCoverageModalData.ar.belongings.footerLinks).toEqual([
      { label: "نص الوثيقة", href: "/pdf/visitors/policy-wording.pdf" },
    ]);
  });
});
