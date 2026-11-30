import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { captureForPath } from "../original-flow-pages";
import { installBoatPlanSelect } from "./boat-plan-select";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const publicUrl = (href: string) =>
  new URL(`../../../public${href}`, import.meta.url);

describe("native boat plan-select layout dependencies", () => {
  it("retains the entire immutable v56 prefix and adds exactly three plan-only source rules", () => {
    const old = readFileSync(
      publicUrl("/qic-pages/boat-flow-native.e6cdd2e8658a.css")
    );
    expect(old.length).toBe(223521);
    expect(createHash("sha256").update(old).digest("hex")).toBe(
      "e6cdd2e8658aa811915b8bf2d5a72af00b83b138d59f146e1c855923152e769e"
    );
    const href = captureForPath(
      "/ar/boat-yacht-insurance/plan-select"
    )!.styleHref;
    const now = readFileSync(publicUrl(href));
    expect(now.subarray(0, old.length).equals(old)).toBe(true);
    expect(href).toBe(
      `/qic-pages/boat-flow-native.${createHash("sha256").update(now).digest("hex").slice(0, 12)}.css`
    );
    const rules = read(
      "../../../../reference/v57-boat-plan-layout/source-button-dependencies.css"
    )
      .trim()
      .split("\n");
    expect(rules).toHaveLength(3);
    expect(rules[0]).toBe(
      ".btnSecond{border:1px solid #5927ff;border-radius:16px;font-weight:600;font-size:18px;line-height:24px;letter-spacing:-.02em;color:#5927ff;height:64px;display:flex;justify-content:center;text-align:center;align-items:center;width:224px;margin:0 auto;transition:.1s}"
    );
    expect(rules[1]).toBe(".btnSecond:hover{opacity:.7}");
    expect(rules[2]).toBe(".btnSecond:active{transform:scale(.97);opacity:1}");
    const scope = 'main[data-product-id="boat-flow-details"] .boat-plan-select';
    // Later immutable additions must not invalidate the exact v57 suffix proof.
    expect(now.subarray(old.length, 224133).toString()).toBe(
      "\n/* v57: exact source secondary-button dependencies, limited to native plan-select. */\n" +
        rules.map(rule => `${scope} ${rule}`).join("\n") +
        "\n"
    );
    // Keep the base dependency less specific than existing component56px/mobile135px rules.
    expect(now.toString()).toContain(
      'main[data-local-boat-native][data-product-id="boat-flow-details"] .comparePlans_item .btnSecond{font-size:18px;height:56px;'
    );
    expect(now.toString()).toContain(
      ".comparePlans_item .btnSecond{max-width:135px}"
    );
  });

  it("keeps both locale templates, titles, exact card/benefit order and four native actions", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(`../original-flows/boat/${locale}-plan-select.html`);
      expect(html).toMatch(
        /class="page-inbound\s+(?:rtl\s+)?boat-plan-select"/
      );
      expect(html).toContain('class="stepQuote noprogress compare-container"');
      expect(html).not.toContain('\n</div>\n<div class="boxForm">');
      expect(html).toContain(
        locale === "ar" ? "المسؤولية تجاه الغير" : "Compare Plans &amp; Select"
      );
      expect(html.match(/class="comparePlans_item"/g)).toHaveLength(2);
      expect(html.match(/data-local-boat-plan="tpl"/g)).toHaveLength(2);
      expect(html.match(/data-local-boat-plan="comprehensive"/g)).toHaveLength(
        2
      );
      expect(html.match(/class="btnSecond"/g)).toHaveLength(2);
      expect(html.indexOf('data-local-boat-plan="tpl"')).toBeLessThan(
        html.indexOf('data-local-boat-plan="comprehensive"')
      );
      const images = [
        ...html.matchAll(
          /<img src="\/qic-product-assets\/([^" ]+)" alt="(?:damage|water|outboard|personal|passenger|transit)[^"]*">/g
        ),
      ].map(m => m[1]);
      expect(images).toEqual([
        "damage-by-you.cf242e9c.svg",
        "damage-to-you-grey.df63802b.svg",
        "water-skiers-grey.d08a7253.svg",
        "outboard-motor-grey.67298859.svg",
        "personal-accident-grey.d8a571e3.svg",
        "trailers-grey.551cadde.svg",
        "passenger-legal-grey.4d88615a.svg",
        "personal-effects-grey.0c350983.svg",
        "transit-grey.7b8064d0.svg",
        "damage-by-you.cf242e9c.svg",
        "damage-to-you.8015116c.svg",
        "water-skiers.715757fa.svg",
        "outboard-motor.21535117.svg",
        "personal-accident.c9377a63.svg",
        "trailers.a9a6d3e9.svg",
        "passenger-legal.c19efc07.svg",
        "personal-effects.8b246c1e.svg",
        "transit.0381d794.svg",
      ]);
      expect(html).not.toMatch(
        /class="progress"|<script|<iframe|data-local-boat-field=|\baction=|https:\/\/static\.qic/
      );
    }
  });
});

describe.skipIf(typeof document === "undefined")(
  "native plan actions and cleanup",
  () => {
    it("all four source actions work once and headers clean up after scroll", () => {
      const root = document.createElement("main");
      root.innerHTML = read("../original-flows/boat/en-plan-select.html");
      const onTPL = vi.fn(),
        onComprehensive = vi.fn();
      const dispose = installBoatPlanSelect(root, { onTPL, onComprehensive });
      const tpl = root.querySelectorAll<HTMLElement>(
        '[data-local-boat-plan="tpl"]'
      );
      const comp = root.querySelectorAll<HTMLElement>(
        '[data-local-boat-plan="comprehensive"]'
      );
      tpl[0].click();
      tpl[1].dispatchEvent(
        new KeyboardEvent("keydown", {
          key: " ",
          bubbles: true,
          cancelable: true,
        })
      );
      comp[0].click();
      comp[1].dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Enter",
          bubbles: true,
          cancelable: true,
        })
      );
      expect(onTPL).toHaveBeenCalledTimes(2);
      expect(onComprehensive).toHaveBeenCalledTimes(2);
      dispose();
      dispose();
      tpl[0].click();
      comp[0].click();
      expect(onTPL).toHaveBeenCalledTimes(2);
      expect(onComprehensive).toHaveBeenCalledTimes(2);
      expect(root.querySelectorAll(".header_line")).toHaveLength(0);
    });
  }
);
