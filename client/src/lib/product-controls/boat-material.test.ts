import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { boatMarinaPath, installBoatMarinaControls } from "./boat-marina";
import { boatTypePath } from "./boat-type";
import {
  boatMaterialPath,
  BOAT_MATERIAL_ROUTE,
  installBoatMaterialControls,
} from "./boat-material";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
  flowEntryPath,
} from "../original-flow-pages";
import { productForPath, localHref } from "../local-pages";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
vi.stubGlobal("window", {
  location: { origin: "https://example.manus.space" },
});
const orders = {
  ar: ["ألومنيوم", "ألياف زجاجية", "خشب", "فولاذ"],
  en: ["Aluminium", "Fiber Glass", "Steel", "Wooden"],
};

const titles = { ar: "إختر هيكل المركب", en: "Select Material of Hull" };

describe("native local boat material contract", () => {
  it("registers same-language material, type continuation and back without changing the landing entry", () => {
    for (const locale of ["ar", "en"] as const) {
      const path = boatMaterialPath(locale),
        capture = captureForPath(path)!;
      expect(path).toBe(`/${locale}/${BOAT_MATERIAL_ROUTE}`);
      expect(capture).toMatchObject({
        productId: "boat",
        locale,
        entry: false,
        htmlKey: `boat/${locale}-boat-material.html`,
        previousRoute: "boat-yacht-insurance/boat-marina",
        styleHref: expect.stringMatching(
          /^\/qic-pages\/boat-flow-native\.[a-f0-9]{12}\.css$/
        ),
        title: titles[locale],
      });
      expect(nextCapturedPath(captureForPath(boatMarinaPath(locale))!)).toBe(
        path
      );
      expect(previousCapturedPath(capture, "boat-yacht-insurance")).toBe(
        boatMarinaPath(locale)
      );
      expect(nextCapturedPath(capture)).toBe(boatTypePath(locale));
      expect(productForPath(path)?.id).toBe("boat");
      expect(localHref(path, locale)).toBe(path);
      expect(flowEntryPath("boat", locale)).toBeNull();
      expect(productForPath(boatTypePath(locale))?.id).toBe("boat");
    }
  });

  it("uses exact source render shape, four locale-specific chips, shell, step2 progress and complete help", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(`../original-flows/boat/${locale}-boat-material.html`);
      expect(html).toContain(
        'data-product-id="boat-flow-material" data-local-boat-native'
      );
      expect(html).toContain('data-original-flow-product="boat"');
      expect(html).toContain(titles[locale]);
      for (const cls of [
        "boat-boat-material",
        "headerBlock_rr",
        "boxForm_heading",
        "col-2",
        "form_radio_btn centered",
        "conctactUs",
        "maskInp_mini",
      ])
        expect(html).toContain(cls);
      expect(html).not.toContain("radio_group");
      expect([
        ...html.matchAll(/data-local-material-choice="\d"/g),
      ]).toHaveLength(4);
      expect(
        [
          ...html.matchAll(
            /data-test="boat-material-hull-chip-\d-label"[^>]*>([^<]+)</g
          ),
        ].map(m => m[1].trim())
      ).toEqual(orders[locale]);
      expect(html).toContain('style="width:12%"');
      expect(html).toContain('style="width:18%"');
      expect(html).toContain('data-local-phone-owner="boat-material"');
      expect(html).toContain("data-local-material-help-boundary");
      expect(html).not.toMatch(
        /<script|<iframe|https:\/\/static\.qic|\/api\/|data-original-flow-next|data-original-flow-gate|data-local-marina-|\baction=/
      );
    }
  });

  it("shares only the scoped native shell CSS with original two-column/centered rules in source cascade order", () => {
    const css = read(
      "../../../public/qic-pages/boat-flow-native.0064e0b95d35.css"
    );
    expect(css).toContain("main[data-local-boat-native] .col-2");
    expect(css).toContain("grid-template-columns: 1fr 1fr");
    expect(css).toContain("grid-gap: 12px");
    expect(css).toContain("height: 56px");
    expect(css).toContain("main[data-local-boat-native] .centered label");
    expect(css.indexOf(".col-2 label")).toBeLessThan(
      css.indexOf("height: 52px")
    );
    expect(css).not.toMatch(/url\(["']?https?:\/\//);
    expect(css).not.toContain("@import");
  });

  it("has narrow delegation, DOM-only choices and shared full cleanup instead of provider effects", () => {
    const boat = read("./boat.ts"),
      material = read("./boat-material.ts"),
      shell = read("./boat-choice-shell.ts"),
      page = read("../../pages/OriginalFlowPage.tsx");
    expect(boat).toContain('main[data-product-id="boat-flow-material"]');
    expect(boat).toContain("installBoatMaterialControls(root, context)");
    expect(material).toContain("backPath: boatMarinaPath(context.locale)");
    expect(material).toContain(
      "context.navigate(boatTypePath(context.locale))"
    );
    expect(material).toContain("rememberBoatMaterialDisplay(");
    expect(material + shell).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage|setMaterialHull|getMaterials)\b/
    );
    for (const cleanup of [
      "phone?.dispose()",
      "closeHelp(false)",
      "main.innerHTML = initialMarkup",
      'viewport.removeAttribute("data-local-boat-marina")',
      'doc.removeEventListener("keydown", trapFocus, true)',
    ])
      expect(shell).toContain(cleanup);
    expect(page).toContain(
      'capture?.route === "boat-yacht-insurance/boat-material"'
    );
  });

  it.skipIf(typeof document === "undefined")(
    "all marina/material choices navigate once locally and disposer removes ownership",
    () => {
      for (const locale of ["ar", "en"] as const) {
        for (const step of ["marina", "material"] as const) {
          const root = document.createElement("div");
          root.innerHTML = read(
            `../original-flows/boat/${locale}-boat-${step}.html`
          );
          const navigate = vi.fn(),
            onNotice = vi.fn();
          const context = {
            locale,
            route: `boat-yacht-insurance/boat-${step}`,
            navigate,
            onNotice,
          };
          const dispose =
            step === "marina"
              ? installBoatMarinaControls(root, context)
              : installBoatMaterialControls(root, context);
          const labels = [
            ...root.querySelectorAll<HTMLElement>(".form_radio_btn label"),
          ];
          labels.forEach((label, i) => {
            label.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: i % 2 ? "Enter" : " ",
                bubbles: true,
              })
            );
            expect(navigate).toHaveBeenCalledTimes(i + 1);
            expect(onNotice).not.toHaveBeenCalled();
            expect(navigate).toHaveBeenLastCalledWith(
              step === "marina"
                ? boatMaterialPath(locale)
                : boatTypePath(locale)
            );
          });
          const calls = navigate.mock.calls.length + onNotice.mock.calls.length;
          dispose();
          dispose();
          labels[0].click();
          expect(navigate.mock.calls.length + onNotice.mock.calls.length).toBe(
            calls
          );
          expect(
            document.documentElement.hasAttribute("data-local-boat-marina")
          ).toBe(false);
        }
      }
    }
  );
});
