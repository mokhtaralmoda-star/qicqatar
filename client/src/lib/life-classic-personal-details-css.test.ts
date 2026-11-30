import { readFileSync } from "node:fs";
import { parse } from "postcss";
import { describe, expect, it } from "vitest";

const source = readFileSync(
  new URL("../../public/qic-pages/personal-details.css", import.meta.url),
  "utf8"
);
const css = parse(source);
const scope = 'main[data-product-id="life-classic-flow-personal-details"]';
const declarations = (selector: string) => {
  const result: Record<string, string> = {};
  css.walkRules(selector, rule => {
    rule.walkDecls(declaration => {
      result[declaration.prop] = declaration.value;
    });
  });
  return result;
};

describe("Personal-details single source focus indicator", () => {
  it("removes only the nested focus-visible rectangle, not global focus indicators", () => {
    expect(
      declarations(
        `${scope} .ds-base-input__wrapper .ds-base-input__field:focus-visible`
      )
    ).toMatchObject({ outline: "none", "outline-offset": "0" });
    expect(
      declarations(`${scope} button:focus-visible,${scope} input:focus-visible`)
    ).toMatchObject({
      outline: "2px solid var(--colorBrdrSrfBrandPurple)",
      "outline-offset": "2px",
    });
  });

  it("keeps the source wrapper focus border and shadow for pointer and keyboard focus", () => {
    const focus = declarations(`${scope} .ds-base-input__wrapper:focus-within`);
    expect(focus["border-color"]).toBe("var(--colorBrdrInputFocus)");
    expect(focus["--ds-base-input-background"]).toBe(
      "var(--colorBgInputFocus)"
    );
    expect(focus["box-shadow"]).toContain("var(--colorAlphaPurple8)");
  });

  it("does not let the filled-state border replace the focused-state border", () => {
    const filled = declarations(
      `${scope} .ds-base-input__wrapper:has(input.ds-base-input__field:not(:placeholder-shown)):not(:focus-within)`
    );
    expect(filled["border-color"]).toBe("var(--colorBrdrInputFilled)");
    expect(
      declarations(
        `${scope} .ds-base-input__wrapper:has(input.ds-base-input__field:not(:placeholder-shown))`
      )
    ).toEqual({});
  });
});
