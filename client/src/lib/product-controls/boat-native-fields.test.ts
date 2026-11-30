import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  acceptsBoatFullNameInput,
  boatRequiredString,
  formatBoatCapacity,
  isBoatNativeFieldValid,
  isBoatQidValid,
  maskBoatChassis,
  maskBoatEngines,
  maskBoatQid,
  maskBoatRegistration,
  parseBoatCapacity,
  trimBoatFullName,
  validBoatFullNameFormat,
  installBoatNativeFields,
} from "./boat-native-fields";

type FragmentFile = {
  errorScopeAttribute: string;
  fragments: Record<
    string,
    Record<string, { html: string; formClass: string }>
  >;
};

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");
const fragments = JSON.parse(
  read("../../../../reference/v55-boat-details/field-native-fragments.json")
) as FragmentFile;

const kinds = [
  "name",
  "registration",
  "chassis",
  "capacity",
  "engines",
  "full-name",
  "qid",
] as const;

describe("bounded v55 native boat field helpers", () => {
  it("uses Source digit normalization and mask slot counts", () => {
    expect(maskBoatRegistration("١٢٣٤٥٦")).toBe("12345");
    expect(maskBoatRegistration("12a-3")).toBe("123");
    expect(maskBoatChassis("Ab-١٢٣_€")).toBe("Ab123");
    expect(maskBoatChassis("a".repeat(51))).toHaveLength(50);
    expect(maskBoatChassis("abCD")).toBe("abCD");
    expect(maskBoatEngines("٠١٢٣٤٥٦")).toBe("012345");
    expect(maskBoatQid("٢١٢٣٤٥٦٧٨٩٠١")).toBe("21234567890");
  });

  it("keeps registration validators separate from the five-slot mask", () => {
    expect(maskBoatRegistration("12")).toBe("12");
    expect(isBoatNativeFieldValid("registration", "registration", "12")).toBe(
      false
    );
    expect(isBoatNativeFieldValid("registration", "registration", "123")).toBe(
      true
    );
    expect(
      isBoatNativeFieldValid("registration", "registration", "12345")
    ).toBe(true);
    expect(
      isBoatNativeFieldValid("registration", "registration", "123456")
    ).toBe(false);
  });

  it("trims required strings before req semantics and preserves the name invalid fallback case", () => {
    expect(boatRequiredString("")).toBe(false);
    expect(boatRequiredString("   ")).toBe(false);
    expect(boatRequiredString("  vessel  ")).toBe(true);
    expect(isBoatNativeFieldValid("name", "name", "   ")).toBe(false);
    expect(isBoatNativeFieldValid("name", "name", "  Sea  ")).toBe(true);
  });

  it("matches exact BaseInput capacity formatting without inventing range rules", () => {
    expect(formatBoatCapacity("")).toBe("");
    expect(formatBoatCapacity("1234567")).toBe("1,234,567");
    expect(formatBoatCapacity("A123B")).toBe("123");
    expect(formatBoatCapacity("abc")).toBe("0");
    expect(formatBoatCapacity("١٢٣")).toBe("0");
    expect(parseBoatCapacity("1,234,567")).toBe("1234567");
    expect(isBoatNativeFieldValid("capacity", "capacity", "0")).toBe(true);
    expect(isBoatNativeFieldValid("capacity", "capacity", "-1")).toBe(true);
  });

  it("implements full-name input rejection, format validation, and submit trimming", () => {
    expect(acceptsBoatFullNameInput("أحمد O'Neil-Smith")).toBe(true);
    expect(acceptsBoatFullNameInput("Name 2")).toBe(false);
    expect(acceptsBoatFullNameInput("Name_2")).toBe(false);
    expect(validBoatFullNameFormat("---___   ")).toBe(false);
    expect(validBoatFullNameFormat("- أحمد -")).toBe(true);
    expect(trimBoatFullName(" _-O'Neil-_")).toBe("O'Neil");
    expect(isBoatNativeFieldValid("full-name", "firstName", "   ")).toBe(false);
    expect(isBoatNativeFieldValid("full-name", "firstName", "---")).toBe(false);
  });

  it("validates QID shape only: eleven digits and a 2/3 lead", () => {
    expect(isBoatQidValid("21234567890")).toBe(true);
    expect(isBoatQidValid("31234567890")).toBe(true);
    expect(isBoatQidValid("11234567890")).toBe(false);
    expect(isBoatQidValid("2123456789")).toBe(false);
    expect(isBoatQidValid("212345678901")).toBe(false);
    expect(isBoatQidValid("2A234567890")).toBe(false);
  });

  it("ships every kind in AR and EN with source wrappers, props, privacy and scoped errors", () => {
    expect(fragments.errorScopeAttribute).toBe("data-v-78b5afd8");
    for (const kind of kinds) {
      for (const locale of ["ar", "en"] as const) {
        const fragment = fragments.fragments[kind][locale];
        expect(fragment.formClass).toMatch(/^boxForm_step[345]$/);
        expect(fragment.html).toContain(`<form class="${fragment.formClass}"`);
        expect(fragment.html).toContain(
          'data-local-boat-field-form="' + kind + '"'
        );
        expect(fragment.html).toContain('class="error-input-message"');
        expect(fragment.html).toContain('data-v-78b5afd8=""');
        expect(fragment.html).toContain('type="submit"');
      }
    }
    expect(fragments.fragments["full-name"].en.html).toContain(
      'class="inputList"'
    );
    expect(fragments.fragments["full-name"].ar.html).toContain(
      'class="reminder"'
    );
    expect(fragments.fragments.engines.en.html).toContain('class="num-input"');
    expect(fragments.fragments.engines.en.html).toContain(
      'name="engines" maxlength="10"'
    );
    expect(fragments.fragments.qid.en.html).toContain(
      "/qic-product-assets/LOCAL-QID.en.1d606f75.png"
    );
    for (const html of Object.values(fragments.fragments).flatMap(kind =>
      Object.values(kind).map(fragment => fragment.html)
    )) {
      expect(html).not.toMatch(/https:\/\//);
      if (html.includes('data-local-boat-field="qid"')) {
        expect(html).toContain('data-private="true"');
        expect(html).toContain('data-hj-suppress=""');
        expect(html).toContain('autocomplete="off"');
      }
    }
  });

  it("keeps extra CSS limited to the approved field/counter/list/guide dependencies", () => {
    const css = read(
      "../../../../reference/v55-boat-details/source-field-extra.css"
    );
    expect(css).toContain(".boxForm_step3 .inputList");
    expect(css).toContain(".boxForm_step5 .num-input");
    expect(css).toContain(".boxForm_step4 .info-vt.info-vt-qid");
    expect(css).toContain(".error-input-message[data-v-78b5afd8]");
    expect(css).not.toContain("boat-flow-native.dd1f36e78379.css");
    expect(css).not.toMatch(/@import|https:\/\//);
  });

  it("keeps the helper local-only and owns capture handlers/cleanup", () => {
    const source = read("./boat-native-fields.ts");
    expect(source).toContain('main[data-product-id="boat-flow-details"]');
    expect(source).toContain('form.addEventListener("submit", onSubmit, true)');
    expect(source).toContain('form.addEventListener("click", onClick, true)');
    expect(source).toContain(
      'form.removeEventListener("submit", onSubmit, true)'
    );
    expect(source).toContain("form.innerHTML = originalMarkup");
    expect(source).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|WebSocket|quote|payment|provider)\b/i
    );
  });

  it.skipIf(typeof document === "undefined")(
    "conditionally smoke-tests submit, clear touched state, and idempotent dispose in a DOM",
    () => {
      const root = document.createElement("main");
      root.dataset.productId = "boat-flow-details";
      root.innerHTML = fragments.fragments.registration.en.html;
      const onValid = vi.fn();
      const dispose = installBoatNativeFields(root, {
        locale: "en",
        kind: "registration",
        onValid,
      });
      const form = root.querySelector<HTMLFormElement>("form")!;
      const input = root.querySelector<HTMLInputElement>("input")!;
      const error = root.querySelector<HTMLElement>(".error-input-message")!;
      form.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true })
      );
      expect(error.hidden).toBe(false);
      input.value = "123";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      expect(error.hidden).toBe(true);
      form.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true })
      );
      expect(onValid).toHaveBeenCalledWith({ registration: "123" });
      input.focus();
      root.querySelector<HTMLButtonElement>(".clearInput")!.click();
      expect(error.hidden).toBe(true);
      dispose();
      dispose();
      expect(root.querySelector("form")?.innerHTML).toBe("");
    }
  );
});
