import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  BOAT_SPEED_ROUTE,
  boatSpeedPath,
  installBoatSpeedControls,
  maskBoatSpeed,
} from "./boat-speed";
import { boatTypePath } from "./boat-type";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "../original-flow-pages";
import { productForPath } from "../local-pages";
import {
  boatTypeDisplay,
  rememberBoatMaterialDisplay,
  syncBoatTypeDisplayRoute,
} from "./boat-type-display";
const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
vi.stubGlobal("window", {
  location: { origin: "https://example.manus.space" },
});
const titles = { ar: "أدخل السرعة القصوى للمركب", en: "Enter Max Speed" };

describe("native local max-speed contract", () => {
  it("connects type to speed and back in both languages without inventing length", () => {
    for (const locale of ["ar", "en"] as const) {
      const path = boatSpeedPath(locale),
        capture = captureForPath(path)!;
      expect(path).toBe(`/${locale}/${BOAT_SPEED_ROUTE}`);
      expect(capture).toMatchObject({
        productId: "boat",
        locale,
        entry: false,
        htmlKey: `boat/${locale}-boat-speed.html`,
        title: titles[locale],
        previousRoute: "boat-yacht-insurance/boat-type",
      });
      expect(nextCapturedPath(captureForPath(boatTypePath(locale))!)).toBe(
        path
      );
      expect(previousCapturedPath(capture, "boat-yacht-insurance")).toBe(
        boatTypePath(locale)
      );
      expect(nextCapturedPath(capture)).toBe(
        `/${locale}/boat-yacht-insurance/boat-name`
      );
      expect(productForPath(path)?.id).toBe("boat");
      expect(
        captureForPath(`/${locale}/boat-yacht-insurance/boat-length`)
      ).toBeNull();
    }
  });
  it("uses the source mask only: three digit slots, Unicode normalization, zero and no numeric range", () => {
    for (const [value, expected] of [
      ["", ""],
      [" ", ""],
      ["0", "0"],
      ["000", "000"],
      ["9999", "999"],
      ["12.5", "125"],
      ["-20", "20"],
      ["abc", ""],
      ["١٢٣٤", "123"],
      ["۰۱۲", "012"],
    ])
      expect(maskBoatSpeed(value)).toBe(expected);
    expect(maskBoatSpeed("0").length).toBe(1);
  });
  it("keeps the native BaseNewForm/BaseInput/BaseButton shape, labels, required errors, progress and help", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(`../original-flows/boat/${locale}-boat-speed.html`);
      expect(html).toContain(titles[locale]);
      for (const cls of [
        "boat-boat-speed",
        "boxForm_step5",
        "groupInput contact-form",
        "placeholder-container bigInp_centered",
        "mainInp bigMainInp",
        "error-input-message",
        "clearInput bigClearInp",
        "conctactUs",
        "maskInp_mini",
      ])
        expect(html).toContain(cls);
      expect(html).toContain('data-test="boat-max-speed-input"');
      expect(html).toContain('type="text" placeholder=" " inputmode="decimal"');
      expect(html).toContain(locale === "ar" ? "السرعة، عقدة" : "Speed, Knots");
      expect(html).toContain(
        locale === "ar" ? "املأ الخانة" : "Fill the field"
      );
      expect(html).toContain(locale === "ar" ? ">متابعة " : ">Proceed ");
      expect(html).toContain('class="light" style="width:31%"');
      expect(html).toContain('class="green" style="width:25%"');
      expect(html).toContain('data-local-phone-owner="boat-speed"');
      expect(html).not.toMatch(
        /<script|<iframe|https:\/\/static\.qic|data-original-flow-next|data-original-flow-gate|data-local-type-|\baction=|\b(?:min|max|step|maxlength)=/
      );
    }
  });
  it("retains only the material display key through speed/back and clears at language/length/exit", () => {
    rememberBoatMaterialDisplay("ar", "1");
    for (const path of [boatSpeedPath("ar"), boatTypePath("ar")]) {
      syncBoatTypeDisplayRoute(path);
      expect(boatTypeDisplay("ar").labels).toHaveLength(11);
    }
    syncBoatTypeDisplayRoute(boatSpeedPath("en"));
    expect(boatTypeDisplay("ar").reference).toBe("public-default");
    rememberBoatMaterialDisplay("ar", "1");
    syncBoatTypeDisplayRoute("/ar/boat-yacht-insurance/boat-length");
    expect(boatTypeDisplay("ar").reference).toBe("public-default");
    syncBoatTypeDisplayRoute("/");
  });
  it("has independent native form ownership and disposes listeners/field without provider/storage effects", () => {
    const speed = read("./boat-speed.ts"),
      boat = read("./boat.ts"),
      page = read("../../pages/OriginalFlowPage.tsx");
    expect(boat).toContain("installBoatSpeedControls(root, context)");
    expect(page).toContain(
      'capture?.route === "boat-yacht-insurance/boat-speed"'
    );
    expect(speed).toContain("form.boxForm_step5");
    expect(speed).toContain(
      'form.removeEventListener("submit", onSubmit, true)'
    );
    expect(speed).toContain("form.requestSubmit()");
    expect(speed).toContain("disposeShell()");
    expect(speed).toContain('boatDetailPath(context.locale, "boat-name")');
    expect(speed).toContain(
      "rememberBoatDetails(context.locale, { speed: input.value })"
    );
    expect(speed).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage|sendBeacon|setMaxSpeed)\b/
    );
  });
  it.skipIf(typeof document === "undefined")(
    "required, zero, clear, help independence and idempotent disposal",
    () => {
      const root = document.createElement("div");
      root.innerHTML = read("../original-flows/boat/ar-boat-speed.html");
      const notice = vi.fn(),
        navigate = vi.fn();
      const dispose = installBoatSpeedControls(root, {
        locale: "ar",
        route: BOAT_SPEED_ROUTE,
        navigate,
        onNotice: notice,
      });
      const form = root.querySelector<HTMLFormElement>(".boxForm_step5")!,
        input = form.querySelector<HTMLInputElement>("input")!,
        error = form.querySelector<HTMLElement>(".error-input-message")!;
      form.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true })
      );
      expect(error.hidden).toBe(false);
      expect(notice).not.toHaveBeenCalled();
      input.value = "٠";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      expect(input.value).toBe("0");
      expect(error.hidden).toBe(true);
      form.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true })
      );
      expect(notice).not.toHaveBeenCalled();
      expect(navigate).toHaveBeenCalledOnce();
      expect(navigate).toHaveBeenCalledWith(
        "/ar/boat-yacht-insurance/boat-name"
      );
      dispose();
      dispose();
      expect(input.value).toBe("");
      form.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true })
      );
      expect(navigate).toHaveBeenCalledOnce();
    }
  );
});
