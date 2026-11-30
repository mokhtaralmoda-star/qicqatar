import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { boatMarinaPath, BOAT_MARINA_ROUTE } from "./boat-marina";
import { boatMaterialPath } from "./boat-material";
import {
  captures,
  captureForPath,
  flowEntryPath,
  nextCapturedPath,
} from "../original-flow-pages";
import { localHref, productForPath } from "../local-pages";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
vi.stubGlobal("window", {
  location: { origin: "https://example.manus.space" },
});
const publicOrders = {
  ar: [
    "الريتز كارلتون",
    "الشيراتون",
    "اللؤلؤة",
    "فور سيزونس",
    "لا توجد مارينا / شواطئ خاصة",
    "ماريوت - راس ابو عبود",
    "مرجان ماريناس - لوسيل",
    "مرسى المركب",
    "ميناء الدوحة",
  ],
  en: [
    "At Residence",
    "Doha Port",
    "Four Seasons",
    "Marriot - Ras Abu Abood",
    "Mourjan Marinas - Lusail",
    "Non Marina base/Private Beaches",
    "Ritz Carlton",
    "Sheraton",
    "The Pearl",
  ],
};

describe("source-backed boat marina local contract", () => {
  it("registers exact same-language routes without changing the landing entry or inventing a next page", () => {
    for (const locale of ["ar", "en"] as const) {
      const path = boatMarinaPath(locale);
      expect(path).toBe(`/${locale}/${BOAT_MARINA_ROUTE}`);
      const capture = captureForPath(path)!;
      expect(capture.productId).toBe("boat");
      expect(capture.entry).toBe(false);
      expect(capture.locale).toBe(locale);
      expect(capture.htmlKey).toBe(`boat/${locale}-boat-marina.html`);
      expect(productForPath(path)?.id).toBe("boat");
      expect(localHref(path, locale)).toBe(path);
      expect(nextCapturedPath(capture)).toBe(boatMaterialPath(locale));
      expect(flowEntryPath("boat", locale)).toBeNull();
      expect(productForPath(boatMaterialPath(locale))?.id).toBe("boat");
    }
  });
  it("preserves two native wrappers, nine chips in the language-specific order and native help content", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(`../original-flows/boat/${locale}-boat-marina.html`);
      expect(html).toContain('data-original-flow-product="boat"');
      expect(html).toContain('data-product-id="boat-flow-marina"');
      for (const cls of [
        "page-inbound",
        "boat-boat-marina",
        "headerBlock_rr",
        "containerMini",
        "scale-progress",
        "boxForm_header",
        "boxForm_heading",
        "radio_group col-1-mobile",
        "conctactUs",
        "helpForm",
        "btnWhatsapp",
        "maskInp_mini",
      ])
        expect(html).toContain(cls);
      expect([...html.matchAll(/data-local-marina-choice="\d"/g)]).toHaveLength(
        9
      );
      expect(
        [
          ...html.matchAll(
            /data-test="boat-marina-chip-\d-label"[^>]*>([^<]+)</g
          ),
        ].map(m => m[1].trim())
      ).toEqual(publicOrders[locale]);
      expect(html).toContain('style="width:12%"');
      expect(html).toContain('style="width:6%"');
      expect(html).not.toMatch(
        /<script|<iframe|https:\/\/static\.qic|\/api\/|data-original-flow-next|data-original-flow-gate|\baction=/
      );
      expect(html).toContain("data-local-marina-help-boundary");
    }
  });
  it("contains only scoped CSS and local original assets", () => {
    const css = read(
      "../../../public/qic-pages/boat-flow-native.0064e0b95d35.css"
    );
    expect(css).toContain("main[data-local-boat-native]");
    expect(css).toContain("BoatMarinaIzmir");
    expect(css).toContain("BoatMarinaURWGeometricArabic");
    expect(css).not.toMatch(/url\(["']?https?:\/\//);
    expect(css).not.toContain("@import");
    expect(css).toContain("max-width: 544px");
    expect(css).toContain("#43ffc7");
  });
  it("registers exactly two extra non-entry captures and manifest routes without duplicates", () => {
    expect(captures).toHaveLength(150);
    expect(captures.filter(c => c.productId === "boat")).toHaveLength(36);
    const manifest = JSON.parse(read("../../../public/manus-routes.json"));
    expect(manifest.routes).toHaveLength(214);
    const paths = manifest.routes.map((r: { path: string }) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(
      paths.filter((path: string) => path.endsWith("/boat-marina"))
    ).toEqual([boatMarinaPath("ar"), boatMarinaPath("en")]);
  });
  it("delegates narrowly and avoids both generic landing and provider ownership", () => {
    const boat = read("./boat.ts"),
      control = read("./boat-choice-shell.ts"),
      marina = read("./boat-marina.ts");
    expect(boat).toContain("context.navigate(boatMarinaPath(context.locale))");
    expect(boat).toContain('main.dataset.sourceTemplateRecovered === "true"');
    expect(control).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage)\b/
    );
    expect(control).toContain("phone?.dispose()");
    expect(control).toContain("closeHelp(false)");
    expect(control).toContain("main.innerHTML = initialMarkup");
    expect(marina).toContain(
      "context.navigate(boatMaterialPath(context.locale))"
    );
  });
});
