import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOAT_TPL_QUOTE_GLYPHS } from "./boat-tpl-quote";

const fixture = JSON.parse(
  readFileSync(
    new URL(
      "../../../../reference/v58-boat-final-layout/source-quote-glyphs.json",
      import.meta.url
    ),
    "utf8"
  )
);

describe("exact recovered native quote glyph dependencies", () => {
  it("preserves the exact Source accordion and copy path data", () => {
    expect(BOAT_TPL_QUOTE_GLYPHS.chevronPath).toBe(fixture.accordion.d);
    expect(BOAT_TPL_QUOTE_GLYPHS.copyPath).toBe(fixture.copy.d);
    expect(fixture.accordion.viewBox).toBe("0 0 20 20");
    expect(fixture.copy.viewBox).toBe("0 0 16 16");
  });

  it("resolves boat to the unchanged local source sprite and exact symbol paths", () => {
    expect(BOAT_TPL_QUOTE_GLYPHS.boatSpriteHref).toBe(fixture.boat.href);
    const bytes = readFileSync(
      new URL(
        "../../../public/qic-product-assets/51254fe20f3553f6655d.svg",
        import.meta.url
      )
    );
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(
      fixture.boat.assetSha256
    );
    const symbol = bytes
      .toString()
      .match(/<symbol\s+id="boat"[\s\S]*?<\/symbol>/)![0];
    expect(
      [...symbol.matchAll(/<path\s+d="([^"]+)"/g)].map(match => match[1])
    ).toEqual(fixture.boat.paths.map((path: { d: string }) => path.d));
    expect(BOAT_TPL_QUOTE_GLYPHS.boatSpriteHref).not.toMatch(
      /https?:|qic\.online/
    );
  });
});
