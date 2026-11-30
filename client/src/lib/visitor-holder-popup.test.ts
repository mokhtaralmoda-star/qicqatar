import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const source = readFileSync(
  new URL("./visitor-holder-controls.ts", import.meta.url),
  "utf8"
);
const css = readFileSync(
  new URL("../../public/qic-pages/visitors-holder-info.css", import.meta.url),
  "utf8"
);

it("keeps in-flow calendar width rules off the fixed popup in either holder field", () => {
  for (const field of ["birthDate", "passportExpiryDate"])
    expect(css).toContain(
      `[data-native-widget=${field}] .ds-base-calendar:not(:has(>[data-local-datepicker]))`
    );
  expect(source).toContain(
    "viewportBottom: () => document.defaultView?.innerHeight"
  );
});

it("layers and reanchors country options above native field labels", () => {
  expect(source).toContain('dropdown.style.zIndex = "10000"');
  expect(source).toContain('"scroll", repositionCountryDropdown, true');
  expect(source).toContain('"resize", repositionCountryDropdown, false');
  expect(css).toContain("[data-local-holder-country]{appearance:none");
  expect(css).toContain("[data-local-holder-country]:focus-visible");
  expect(source).toContain('"ds-dropdown-option--highlighted"');
});
