import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  LIFE_CLASSIC_BENEFICIARY_DEFAULT_YEAR,
  LIFE_CLASSIC_BENEFICIARY_PHONE_MAX_LENGTH,
  filterLifeClassicBeneficiaryFullName,
  filterLifeClassicBeneficiaryEmail,
  isLifeClassicBeneficiaryEmail,
  isLifeClassicBeneficiaryAdult,
  isValidLifeClassicBeneficiaryDob,
  isValidLifeClassicBeneficiaryPhone,
  lifeClassicBeneficiaryDobBounds,
  maskLifeClassicBeneficiaryQid,
  validateLifeClassicBeneficiaryInfo,
} from "./life-classic-beneficiary-info-controls";
import { isLifeClassicBeneficiaryInfoRoute } from "./life-classic-reference-flow";

const controller = readFileSync(
  new URL("./life-classic-beneficiary-info-controls.ts", import.meta.url),
  "utf8"
);
const today = new Date(2026, 10, 21);

describe("Classic local beneficiary-info controls", () => {
  it.each([
    "life-classic/flow/beneficiary-info",
    "/ar/life-classic/flow/beneficiary-info",
    "/en/life-classic/flow/beneficiary-info?reference=1",
  ])("recognizes only the registered beneficiary route %s", route => {
    expect(isLifeClassicBeneficiaryInfoRoute(route)).toBe(true);
  });

  it.each([
    "life-classic",
    "life-classic/flow/kyc-info",
    "life-classic/flow/beneficiary-info/next",
    "/fr/life-classic/flow/beneficiary-info",
  ])("does not take ownership of %s", route => {
    expect(isLifeClassicBeneficiaryInfoRoute(route)).toBe(false);
  });

  it("keeps the source masks exact without an identity service", () => {
    expect(maskLifeClassicBeneficiaryQid("٢١٢٣٤٥٦٧٨٩٠١٢")).toBe("21234567890");
    expect(maskLifeClassicBeneficiaryQid("12-345-678")).toBe("12345678");
    expect(filterLifeClassicBeneficiaryFullName("Ali_12 / أحمد-بن")).toBe(
      "Ali  أحمد-بن"
    );
    expect(filterLifeClassicBeneficiaryFullName("a".repeat(201))).toHaveLength(
      200
    );
    expect(filterLifeClassicBeneficiaryFullName("Ali` أحمد\\بن")).toBe(
      "Ali` أحمدبن"
    );
    expect(LIFE_CLASSIC_BENEFICIARY_PHONE_MAX_LENGTH).toBe(
      "+974 3123 4567".length
    );
  });

  it("uses the source beneficiary DOB window, not the landing 18–70 window", () => {
    const bounds = lifeClassicBeneficiaryDobBounds(today);
    expect(bounds.min).toEqual(new Date(1926, 10, 21));
    expect(bounds.max).toEqual(new Date(2026, 10, 21));
    expect(isValidLifeClassicBeneficiaryDob("01/01/2015", today)).toBe(true);
    expect(isValidLifeClassicBeneficiaryDob("20/11/1926", today)).toBe(false);
    expect(isValidLifeClassicBeneficiaryDob("21/11/1926", today)).toBe(true);
    expect(isValidLifeClassicBeneficiaryDob("22/11/2026", today)).toBe(false);
    expect(LIFE_CLASSIC_BENEFICIARY_DEFAULT_YEAR).toBe(1991);
  });

  it("routes only adults, including the eighteenth birthday, to checkout", () => {
    expect(isLifeClassicBeneficiaryAdult("20/11/2008", today)).toBe(true);
    expect(isLifeClassicBeneficiaryAdult("21/11/2008", today)).toBe(true);
    expect(isLifeClassicBeneficiaryAdult("22/11/2008", today)).toBe(false);
    expect(isLifeClassicBeneficiaryAdult("01/01/2015", today)).toBe(false);
    expect(isLifeClassicBeneficiaryAdult("31/02/2000", today)).toBe(false);
    // Source constructs new Date(year - 18, month, day), including rollover.
    expect(
      isLifeClassicBeneficiaryAdult("01/03/2006", new Date(2024, 1, 29))
    ).toBe(true);
    expect(
      isLifeClassicBeneficiaryAdult("02/03/2006", new Date(2024, 1, 29))
    ).toBe(false);
    expect(
      isLifeClassicBeneficiaryAdult("29/02/2008", new Date(2026, 1, 28))
    ).toBe(false);
    expect(
      isLifeClassicBeneficiaryAdult("29/02/2008", new Date(2026, 2, 1))
    ).toBe(true);
  });

  it("hands off only the current local beneficiary and leaves the guardian boundary intact", () => {
    expect(controller).toContain(
      'if (!isLifeClassicBeneficiaryAdult(fieldValue("dob")))'
    );
    expect(controller).toContain(
      "stageLifeClassicCheckOutPreview(context.locale"
    );
    expect(controller).toContain(
      "context.navigate(lifeClassicCheckOutPreviewPath(context.locale))"
    );
    expect(controller).toContain(
      "if (!handingOff) clearLifeClassicCheckOutPreview()"
    );
    expect(controller).not.toMatch(
      /stage.*(?:Owner|Work|Kyc)|localOnlyNotice\(\)/
    );
  });

  it("matches source QID, phone, email, and full-name validation", () => {
    expect(isValidLifeClassicBeneficiaryPhone("+974 3123 4567")).toBe(true);
    expect(isValidLifeClassicBeneficiaryPhone("+974 2123 4567")).toBe(false);
    expect(isLifeClassicBeneficiaryEmail("person@example.qa")).toBe(true);
    expect(isLifeClassicBeneficiaryEmail("person@example")).toBe(false);
    expect(isLifeClassicBeneficiaryEmail("person..name@example.qa")).toBe(
      false
    );
    expect(isLifeClassicBeneficiaryEmail("person.@example.qa")).toBe(false);

    expect(
      validateLifeClassicBeneficiaryInfo({
        gender: "1",
        relation: "001",
        fullName: "Ali Ahmed",
        dob: "01/01/2015",
        qid: "21234567890",
        countryOfResidence: "",
        countryOfResidenceSelected: true,
        nationality: "",
        nationalitySelected: true,
        phone: "+974 3123 4567",
        email: "person@example.qa",
      })
    ).toEqual([]);

    expect(
      validateLifeClassicBeneficiaryInfo({
        gender: "3",
        relationSelected: false,
        fullName: "A",
        dob: "",
        qid: "3123456789",
        countryOfResidenceSelected: false,
        nationalitySelected: false,
        phone: "+974 2123 4567",
        email: "not-an-email",
      })
    ).toEqual([
      "gender",
      "relation",
      "fullName",
      "dob",
      "qid",
      "countryOfResidence",
      "nationality",
      "phone",
      "email",
    ]);
  });

  it("preserves the local-only route and cleanup contract", () => {
    for (const contract of [
      'main[data-product-id="life-classic-flow-beneficiary-info"]',
      "installed.get(root)?.()",
      "installed.delete(root)",
      "lifeClassicKycInfoPreviewPath",
      "installLifeClassicDatepicker(scope, dateInput",
      "LIFE_CLASSIC_BENEFICIARY_DEFAULT_YEAR",
      "viewportBottom: () =>",
      '".mobile-policy-summary"',
      "footer.getBoundingClientRect().top",
      'root.ownerDocument.addEventListener("click", documentClick, true)',
      'root.addEventListener("submit", submit, true)',
      'setAttribute("data-private", "true")',
      'setAttribute("data-hj-suppress", "")',
      'hasAttribute("data-selected-value")',
      'event.key === "Escape"',
      '["ArrowDown", "ArrowUp", "Home", "End"]',
      "fields.qid.maxLength = qidLength",
      "formatLifeClassicBirthEdit(",
      'typeof maxLength === "number" && maxLength >= 0',
      'else element.removeAttribute("maxlength")',
      'field.value = ""',
      'error.textContent = ""',
    ])
      expect(controller).toContain(contract);

    expect(controller).not.toMatch(
      /\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|FormData|saveLead|acceptance)\b/
    );
    expect(controller).not.toMatch(/event\.key === "Enter"/);
    expect(controller).not.toMatch(/event\.key === " "/);
    expect(controller).not.toContain("lifeClassicBeneficiaryInfoPreviewPath");
  });

  it("uses the source InputEmailQC mask without invented domains or limits", () => {
    expect(filterLifeClassicBeneficiaryEmail(".local..part@.example.qa")).toBe(
      "local.part@example.qa"
    );
    expect(filterLifeClassicBeneficiaryEmail("a%b@c@example.qa")).toBe(
      "ab@cexample.qa"
    );
    expect(filterLifeClassicBeneficiaryEmail("أحمد a+b@example.qa")).toBe(
      "a+b@example.qa"
    );
  });
});
