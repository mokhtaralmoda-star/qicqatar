import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const src = (name: string) =>
  readFileSync(new URL(`./${name}`, import.meta.url), "utf8");
describe("home owner continue (user-requested)", () => {
  it("navigates the owner step to Your coverage instead of a notice", () => {
    const owner = src("home-property.ts").split(
      "function installOwnerProperty"
    )[1];
    const onContinue = owner.split("const onBack")[0];
    expect(onContinue).toContain("HOME_TENANT_COVERAGE_ROUTE");
    expect(onContinue).not.toContain("ownerNotice");
  });
  it("coverage caps owner value and goes back to the owner step", () => {
    const coverage = src("home-coverage.ts");
    expect(coverage).toContain(
      "Math.min(costNumber(costText), TENANT_OVERLIMIT)"
    );
    expect(coverage).toContain("context.navigate(`/${locale}/${backRoute}`)");
  });
  it("owner coverage card shows About property with building value and Edit", () => {
    const coverage = src("home-coverage.ts");
    expect(coverage).toContain('ownerCardTitle: "معلومات عن العقار"');
    expect(coverage).toContain('"أكثر من 500,000 ر.ق"');
    expect(coverage).toContain('cardByIcon("reted-home")');
    expect(coverage).toContain('"owner_property-edit"');
  });
});
