import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  boatTypePath,
  BOAT_TYPE_ROUTE,
  installBoatTypeControls,
} from "./boat-type";
import { boatMaterialPath } from "./boat-material";
import { boatSpeedPath } from "./boat-speed";
import {
  BOAT_PUBLIC_TYPE_LABELS,
  BOAT_FIBER_GLASS_REFERENCE_AR,
  boatTypeDisplay,
  rememberBoatMaterialDisplay,
  syncBoatTypeDisplayRoute,
} from "./boat-type-display";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
  flowEntryPath,
} from "../original-flow-pages";
import { localHref, productForPath } from "../local-pages";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const titles = { ar: "إختر نوع المركب", en: "Select Vessel Type" };
vi.stubGlobal("window", {
  location: { origin: "https://example.manus.space" },
});
afterEach(() => syncBoatTypeDisplayRoute("/"));

describe("native local vessel-type display contract", () => {
  it("registers same-language type/speed/back without changing entry", () => {
    for (const locale of ["ar", "en"] as const) {
      const path = boatTypePath(locale),
        capture = captureForPath(path)!;
      expect(path).toBe(`/${locale}/${BOAT_TYPE_ROUTE}`);
      expect(capture).toMatchObject({
        productId: "boat",
        locale,
        entry: false,
        htmlKey: `boat/${locale}-boat-type.html`,
        previousRoute: "boat-yacht-insurance/boat-material",
        title: titles[locale],
        styleHref: expect.stringMatching(
          /^\/qic-pages\/boat-flow-native\.[a-f0-9]{12}\.css$/
        ),
      });
      expect(nextCapturedPath(captureForPath(boatMaterialPath(locale))!)).toBe(
        path
      );
      expect(previousCapturedPath(capture, "boat-yacht-insurance")).toBe(
        boatMaterialPath(locale)
      );
      expect(nextCapturedPath(capture)).toBe(boatSpeedPath(locale));
      expect(productForPath(path)?.id).toBe("boat");
      expect(localHref(path, locale)).toBe(path);
      expect(flowEntryPath("boat", locale)).toBeNull();
      expect(productForPath(boatSpeedPath(locale))?.id).toBe("boat");
    }
  });
  it("uses source BaseNewForm/radio_group and all public default labels, step3/16 and full help", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(`../original-flows/boat/${locale}-boat-type.html`);
      expect(html).toContain(
        'data-product-id="boat-flow-type" data-local-boat-native'
      );
      expect(html).toContain(titles[locale]);
      for (const cls of [
        "boat-boat-type",
        "headerBlock_rr",
        "boxForm_heading",
        "radio_group col-1-mobile",
        "conctactUs",
        "maskInp_mini",
      ])
        expect(html).toContain(cls);
      expect([...html.matchAll(/data-local-type-choice="\d+"/g)]).toHaveLength(
        15
      );
      expect(
        [
          ...html.matchAll(
            /data-test="boat-type-chip-\d+-label"[^>]*>([^<]+)</g
          ),
        ].map(m => m[1].trim())
      ).toEqual(BOAT_PUBLIC_TYPE_LABELS[locale]);
      expect(html).toContain('style="width:18%"');
      expect(html).toContain('style="width:25%"');
      expect(html).toContain('data-local-phone-owner="boat-type"');
      expect(html).toContain("data-local-type-help-boundary");
      expect(html).not.toMatch(
        /centered|col-2|<script|<iframe|https:\/\/static\.qic|\/api\/|data-original-flow-next|data-original-flow-gate|data-local-material-|\baction=/
      );
    }
  });
  it("preserves the exact visible AR11 reference and shows the public label list (never an empty page) for the other materials", () => {
    expect(BOAT_FIBER_GLASS_REFERENCE_AR).toEqual([
      "House Boat",
      "الزوارق",
      "جت سكي",
      "زورق سريع",
      "سنتر كونسول",
      "كادي كابين",
      "لنج - ألياف زجاجية",
      "يخت",
      "يخت سريع",
      "يخت شراعي",
      "يخت صيد ترفيهي",
    ]);
    for (const locale of ["ar", "en"] as const) {
      for (const index of ["0", "1", "2", "3"]) {
        rememberBoatMaterialDisplay(locale, index);
        syncBoatTypeDisplayRoute(boatTypePath(locale));
        const display = boatTypeDisplay(locale);
        if (index === "1") {
          expect(display.reference).toBe(
            locale === "ar" ? "screenshot-ar" : "public-label-counterpart"
          );
          expect(display.labels).toHaveLength(11);
          expect(
            display.labels.every(label =>
              BOAT_PUBLIC_TYPE_LABELS[locale].includes(label)
            )
          ).toBe(true);
        } else
          expect(display).toEqual({
            reference: "public-default",
            labels: BOAT_PUBLIC_TYPE_LABELS[locale],
          });
      }
    }
  });
  it("retains only the same-language material/type/speed chain and clears on exit, language or invalid choice", () => {
    for (const exit of [
      "/ar/boat-yacht-insurance/boat-marina",
      "/ar/boat-yacht-insurance",
      "/en/boat-yacht-insurance/boat-type",
      "/ar/home-insurance",
      "/",
      "/ar/boat-yacht-insurance/boat-type-more",
    ]) {
      rememberBoatMaterialDisplay("ar", "1");
      syncBoatTypeDisplayRoute(boatMaterialPath("ar"));
      expect(boatTypeDisplay("ar").labels).toHaveLength(11);
      syncBoatTypeDisplayRoute(exit);
      expect(boatTypeDisplay("ar")).toEqual({
        reference: "public-default",
        labels: BOAT_PUBLIC_TYPE_LABELS.ar,
      });
    }
    rememberBoatMaterialDisplay("ar", "invalid");
    expect(boatTypeDisplay("ar").reference).toBe("public-default");
  });
  it("owns only native type controls and source-unavailable notices, without provider effects or persistence", () => {
    const boat = read("./boat.ts"),
      type = read("./boat-type.ts"),
      state = read("./boat-type-display.ts"),
      shell = read("./boat-choice-shell.ts"),
      page = read("../../pages/OriginalFlowPage.tsx");
    expect(boat).toContain('main[data-product-id="boat-flow-type"]');
    expect(boat).toContain("installBoatTypeControls(root, context)");
    expect(type).toContain("backPath: boatMaterialPath(context.locale)");
    expect(type).toContain('display.reference === "unavailable"');
    expect(type).toContain("main.innerHTML = initialMarkup");
    expect(type).toContain("context.navigate(boatSpeedPath(context.locale))");
    expect(type + state + shell).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage|setMaterialHull|getVesselTypes|setVesselType|sendBeacon)\b/
    );
    expect(page).toContain(
      'capture?.route === "boat-yacht-insurance/boat-type"'
    );
    expect(page).toContain(
      "syncBoatTypeDisplayRoute(window.location.pathname)"
    );
  });
  it.skipIf(typeof document === "undefined")(
    "native11 DOM, keyboard selection and cleanup are local only",
    () => {
      rememberBoatMaterialDisplay("ar", "1");
      const root = document.createElement("div");
      root.innerHTML = read("../original-flows/boat/ar-boat-type.html");
      const navigate = vi.fn(),
        onNotice = vi.fn();
      const dispose = installBoatTypeControls(root, {
        locale: "ar",
        route: BOAT_TYPE_ROUTE,
        navigate,
        onNotice,
      });
      const labels = [
        ...root.querySelectorAll<HTMLElement>(".form_radio_btn label"),
      ];
      expect(labels).toHaveLength(11);
      labels.forEach((label, i) => {
        label.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: i % 2 ? "Enter" : " ",
            bubbles: true,
          })
        );
        expect(navigate).toHaveBeenCalledTimes(i + 1);
        expect(navigate).toHaveBeenLastCalledWith(boatSpeedPath("ar"));
      });
      expect(onNotice).not.toHaveBeenCalled();
      dispose();
      dispose();
      labels[0].click();
      expect(navigate).toHaveBeenCalledTimes(11);
      expect(root.querySelectorAll(".form_radio_btn")).toHaveLength(15);
    }
  );
});
