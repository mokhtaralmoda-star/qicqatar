import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { captureForPath, captures } from "../original-flow-pages";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const publicBytes = (href: string) =>
  readFileSync(new URL(`../../../public${href}`, import.meta.url));
const voidTags = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

type Frame = { tag: string; classes: string[] };
/** Static template structure, including SVG and help; no Source code execution. */
function templateFrames(html: string) {
  const frames: Frame[] = [];
  const boxes: { parent: Frame | undefined; ancestors: Frame[] }[] = [];
  const errors: string[] = [];
  for (const match of html.matchAll(
    /<!--[\s\S]*?-->|<\/?([a-zA-Z][\w:-]*)\b[^>]*>/g
  )) {
    const tag = match[1]?.toLowerCase();
    if (!tag) continue;
    const token = match[0];
    if (token.startsWith("</")) {
      const last = frames.pop();
      if (last?.tag !== tag) errors.push(`${last?.tag ?? "none"} -> ${tag}`);
      continue;
    }
    const classes = /\bclass="([^"]*)"/.exec(token)?.[1].split(/\s+/) ?? [];
    if (classes.includes("boxForm"))
      boxes.push({ parent: frames.at(-1), ancestors: [...frames] });
    if (!voidTags.has(tag) && !token.endsWith("/>"))
      frames.push({ tag, classes });
  }
  return { boxes, errors, unclosed: frames };
}

const routes = ["plan-select", "plan-tpl-commercialtype", "tpl-quote"] as const;
describe("native no-progress boat form containment", () => {
  for (const locale of ["ar", "en"] as const)
    for (const route of routes) {
      it(`${locale}/${route} keeps the form inside its native container and preserves help ownership`, () => {
        const html = read(`../original-flows/boat/${locale}-${route}.html`);
        const structure = templateFrames(html);
        expect(structure.errors).toEqual([]);
        expect(structure.unclosed).toEqual([]);
        expect(structure.boxes).toHaveLength(1);
        expect(structure.boxes[0].parent?.classes).toContain("containerMini");
        expect(structure.boxes[0].ancestors.map(frame => frame.tag)).toContain(
          "main"
        );
        expect(html).not.toContain('\n</div>\n<div class="boxForm">');
        expect(html).toMatch(
          /class="stepQuote noprogress(?: compare-container)?"/
        );
        expect(html).toContain("data-local-details-help");
        expect(html).toContain("data-local-details-modal");
        expect(html).not.toMatch(
          /<script|<iframe|action="https?:|href="https?:/i
        );
        const capture = captureForPath(
          `/${locale}/boat-yacht-insurance/${route}`
        )!;
        expect(capture).toBeDefined();
        expect(capture.styleHref).toMatch(
          /boat-flow-native\.[a-f0-9]{12}\.css$/
        );
      });
    }

  it("retains the complete v57 CSS and restores only the two final pages' exact responsive source rules", () => {
    const previous = publicBytes(
      "/qic-pages/boat-flow-native.c18d42aa21b9.css"
    );
    expect(previous.length).toBe(224133);
    expect(createHash("sha256").update(previous).digest("hex")).toBe(
      "c18d42aa21b9a447bb4eb2f7de73b7117a772dcf4e95e8af569dcb330f2851ef"
    );
    const href = captureForPath(
      "/ar/boat-yacht-insurance/tpl-quote"
    )!.styleHref;
    const current = publicBytes(href);
    expect(current.subarray(0, previous.length).equals(previous)).toBe(true);
    expect(href).toBe(
      `/qic-pages/boat-flow-native.${createHash("sha256").update(current).digest("hex").slice(0, 12)}.css`
    );
    const suffix = current.subarray(previous.length).toString();
    const select = (className: string) =>
      ["boat-plan-tpl-commercialtype", "boat-tpl-quote"]
        .map(
          page =>
            `main[data-product-id="boat-flow-details"] .${page} .${className}`
        )
        .join(",");
    expect(suffix).toBe(
      "\n/* v58: exact Source responsive form rules for the two final boat screens only. */\n" +
        `@media(max-width:1220px){${select("boxForm")}{padding:32px 40px}${select("boxForm_heading")}{font-size:32px;line-height:40px}}\n` +
        `@media(max-width:550px){${select("boxForm")}{padding:32px 16px 32px}}\n`
    );
    expect(
      read(
        "../../../../reference/v58-boat-final-layout/source-responsive-form-rules.css"
      )
        .trim()
        .split("\n")
    ).toEqual([
      "@media(max-width:1220px){.boxForm{padding:32px 40px}}",
      "@media(max-width:1220px){.boxForm_heading{font-size:32px;line-height:40px}}",
      "@media(max-width:550px){.boxForm{padding:32px 16px 32px}}",
    ]);
    expect(captures.filter(capture => capture.styleHref === href)).toHaveLength(
      36
    );
    expect(suffix).not.toMatch(
      /boat-plan-select|btn|chip|quote__|(?:^|[;{])height:|margin|url\(|@import/
    );
  });

  it("preserves the native two-choice order and all existing local quote sections", () => {
    for (const locale of ["ar", "en"] as const) {
      const usage = read(
        `../original-flows/boat/${locale}-plan-tpl-commercialtype.html`
      );
      const labels = [
        ...usage.matchAll(/<div class="chip">([^<]+)<\/div>/g),
      ].map(match => match[1]);
      expect(labels).toEqual(
        locale === "ar"
          ? ["استخدام شخصي", "تجاري"]
          : ["Personal Usage", "Commercial Usage"]
      );
      const quote = read(`../original-flows/boat/${locale}-tpl-quote.html`);
      expect(
        [...quote.matchAll(/data-local-section="([^"]+)"/g)].map(
          match => match[1]
        )
      ).toEqual(["information", "inclusive", "boat-info", "policy-owner"]);
      // Shared source QuoteCheckout: payment method radios, acceptance, SSL note.
      expect(quote).toContain('<div class="quote-checkout">');
      expect(quote).toContain('class="quote__method-radio"');
      expect(quote).toContain('id="acceptCheck"');
      expect(quote).toContain('class="ssl-att"');
      expect(quote).toContain('data-local-action="local-payment-boundary"');
      expect(quote).not.toContain('data-local-action="local-apple-pay"');
      expect(quote).toContain('data-local-action="local-payment-terms"');
      expect(quote).not.toMatch(
        /data-local-policy-field="(?:phone|passport)"|ApplePaySession/i
      );
    }
  });
});
