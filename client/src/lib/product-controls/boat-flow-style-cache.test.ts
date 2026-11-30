import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { captureForPath, captures } from "../original-flow-pages";
import { boatMarinaPath } from "./boat-marina";
import { boatMaterialPath } from "./boat-material";
import { boatTypePath } from "./boat-type";
import { boatSpeedPath } from "./boat-speed";
import { BOAT_DETAIL_STEPS, boatDetailPath } from "./boat-details-routes";
const publicUrl = (href: string) =>
  new URL(`../../../public${href}`, import.meta.url);
const routes = [
  boatMarinaPath("ar"),
  boatMarinaPath("en"),
  boatMaterialPath("ar"),
  boatMaterialPath("en"),
  boatTypePath("ar"),
  boatTypePath("en"),
  boatSpeedPath("ar"),
  boatSpeedPath("en"),
  ...BOAT_DETAIL_STEPS.flatMap(step =>
    (["ar", "en"] as const).map(locale => boatDetailPath(locale, step))
  ),
];
describe("native boat stylesheet cache identity", () => {
  it("assigns every sent native boat screen one content-addressed local CSS asset", () => {
    const hrefs = routes.map(route => captureForPath(route)!.styleHref);
    expect(new Set(hrefs).size).toBe(1);
    expect(hrefs[0]).toMatch(
      /^\/qic-pages\/boat-flow-native\.[a-f0-9]{12}\.css$/
    );
    expect(hrefs[0]).not.toBe("/qic-pages/boat-flow-marina.css");
    expect(hrefs[0]).not.toBe("/qic-pages/boat-flow-native.0064e0b95d35.css");
    expect(hrefs[0]).not.toBe("/qic-pages/boat-flow-native.0c2c2ba32736.css");
    expect(existsSync(publicUrl(hrefs[0]))).toBe(true);
    expect(captures.filter(c => c.styleHref === hrefs[0])).toHaveLength(
      routes.length
    );
  });
  it("hashes actual new bytes while retaining the accepted immutable prefixes", () => {
    const href = captureForPath(boatSpeedPath("ar"))!.styleHref;
    const bytes = readFileSync(publicUrl(href));
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
    expect(href).toBe(`/qic-pages/boat-flow-native.${hash}.css`);
    const accepted = readFileSync(
      publicUrl("/qic-pages/boat-flow-native.0064e0b95d35.css")
    );
    expect(createHash("sha256").update(accepted).digest("hex")).toBe(
      "0064e0b95d35cf96ac5253b19998ed70015397a36ded25d1c99ce0022b269c3a"
    );
    expect(
      accepted.equals(
        readFileSync(publicUrl("/qic-pages/boat-flow-marina.css"))
      )
    ).toBe(true);
    const speed = readFileSync(
      publicUrl("/qic-pages/boat-flow-native.0c2c2ba32736.css")
    );
    expect(createHash("sha256").update(speed).digest("hex").slice(0, 12)).toBe(
      "0c2c2ba32736"
    );
    expect(speed.subarray(0, accepted.length).equals(accepted)).toBe(true);
    expect(bytes.subarray(0, speed.length).equals(speed)).toBe(true);
    const details = readFileSync(
      publicUrl("/qic-pages/boat-flow-native.6d646525718c.css")
    );
    expect(
      createHash("sha256").update(details).digest("hex").slice(0, 12)
    ).toBe("6d646525718c");
    expect(bytes.subarray(0, details.length).equals(details)).toBe(true);
    const repair = bytes.subarray(details.length).toString();
    const calendarRepair = readFileSync(
      publicUrl("/qic-pages/boat-flow-native.421ecd8f4102.css")
    );
    expect(calendarRepair.length).toBe(223252);
    expect(createHash("sha256").update(calendarRepair).digest("hex")).toBe(
      "421ecd8f41027cbfc3b33c3d1c9cbcc23f8d9c32f04f510524775c2ff3341534"
    );
    expect(
      bytes.subarray(0, calendarRepair.length).equals(calendarRepair)
    ).toBe(true);
    expect(repair).toContain(".uppercase{text-transform:uppercase}");
    expect(repair).toContain(
      ".vc-pane-container{width:100%;position:relative;top:0;"
    );
    expect(repair).toContain(".vc-arrows-container{");
    const addition = bytes.subarray(speed.length).toString();
    for (const token of [
      ".boxForm_step3",
      ".boxForm_step4",
      ".boxForm_step8",
      ".num-input",
      ".vc-day",
      ".gridSelect",
      ".quote",
    ])
      expect(addition).toContain(token);
    for (const selector of addition.matchAll(/([^{}]+)\{/g)) {
      if (
        !selector[1].includes("@media") &&
        !selector[1].includes("/*") &&
        !selector[1].includes("@keyframes") &&
        !/^\s*(?:from|to|[\d.% ,]+)\s*$/.test(selector[1])
      )
        expect(selector[1]).toContain('[data-product-id="boat-flow-details"]');
    }
  });
  it("adds only the user-requested native 40px Proceed spacing, retaining the 16px input grids", () => {
    const bytes = readFileSync(
      publicUrl(captureForPath(boatSpeedPath("ar"))!.styleHref)
    );
    const source = readFileSync(
      new URL(
        "../../../../reference/v56-boat-form-spacing/source-form-spacing.css",
        import.meta.url
      ),
      "utf8"
    );
    expect(source).toContain(".btn.btnMrg{margin-top:40px}");
    expect(source).toContain(
      ".groupInput{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));grid-gap:16px}"
    );
    expect(source).toContain(
      ".inputList{display:grid;grid-gap:16px;position:relative}"
    );
    // The exact extracted rules are a committed, bounded fixture;
    // the full audited vendor CSS is reference-only, not a CI dependency.
    expect(source.trim().split("\n")).toHaveLength(3);
    const suffix = bytes.subarray(223252, 223521).toString();
    expect(suffix).toBe(
      "\n/* v56: user-requested field/Proceed spacing; native btnMrg value, scoped to boat field forms only. */\n" +
        'main[data-product-id="boat-flow-speed"] form.boxForm_step5 > .btn,main[data-product-id="boat-flow-details"] form[data-local-boat-field-form] > .btn{margin-top:40px}\n'
    );
    // The calendar already has its native 40px margin. Do not double it.
    expect(suffix).not.toMatch(
      /calendar|helpForm|boat-flow-marina|boat-flow-material|boat-flow-type|padding|height|font|gap:/
    );
  });
  it("keeps accepted layout/fonts and every new style asset local", () => {
    const css = readFileSync(
      publicUrl(captureForPath(boatMaterialPath("en"))!.styleHref),
      "utf8"
    );
    expect(css).toContain("main[data-local-boat-native] .col-2");
    expect(css).toContain("max-width: 544px");
    expect(css).toContain("BoatMarinaURWGeometricArabic");
    expect(css).not.toMatch(/url\(["']?https?:\/\//);
    expect(css).not.toContain("@import");
  });
});
