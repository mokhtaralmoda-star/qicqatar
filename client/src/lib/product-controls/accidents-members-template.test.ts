import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
const read = (name: string) =>
  readFileSync(new URL(name, import.meta.url), "utf8");
describe("native members template integration", () => {
  it.each(["ar", "en"] as const)(
    "retains %s native primary role and single-select mobile shell",
    locale => {
      const html = read(`../original-flows/accidents/${locale}-members.html`);
      expect(html).toContain(
        locale === "ar" ? "الشخص المؤمن" : "Policy Holder"
      );
      expect(html).toContain("data-accidents-member-mobile");
      expect(html).toContain("accidents-member-select-close");
      expect(html).not.toMatch(
        /<script|<iframe|<object|\son\w+\s*=|data-manus|\saction=|\sformaction=/i
      );
      expect(html).toContain(
        locale === "ar"
          ? "جميع البيانات التي نجمعها محمية وتستعمل فقط لتحسين تجربتك"
          : "All the data we collect is protected and is only used to improve your experience"
      );
      if (locale === "en")
        expect(html).not.toContain("جميع البيانات التي نجمعها");
    }
  );
  it("looks up source templates on the owning main and falls back to its native holder card", () => {
    const code = read("./accidents-members.ts");
    expect(code).toContain("root.querySelector<HTMLTemplateElement>");
    expect(code).toContain(
      'checkPrototype?.querySelector<HTMLElement>(".addMembers__item")'
    );
    expect(code).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|new WebSocket/
    );
  });
  it("uses the single source catalog and updates mobile title from the opened field", () => {
    const code = read("./accidents-members-select.ts");
    expect(code).toContain(
      'import membersCatalog from "./accidents-members-catalog.json"'
    );
    expect(code).toContain(
      'popup.querySelector<HTMLElement>(".mobile-select__title")'
    );
    expect(code).toContain("title.textContent = label?.textContent");
  });
});
