import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  accidentsQuoteHelpPhoneCopy,
  accidentsContactsPhoneEdit,
  accidentsContactsPhonePlaceholder,
  accidentsContactsPhoneValid,
  installAccidentsQuoteHelpPhone,
} from "./accidents-quote-help-phone";

const readTemplate = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../original-flows/accidents/${locale}-user-contacts.html`,
      import.meta.url
    ),
    "utf8"
  );

function click(element: Element): void {
  element.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true })
  );
}

function key(element: Element, keyName: string): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    bubbles: true,
    cancelable: true,
    key: keyName,
  });
  element.dispatchEvent(event);
  return event;
}

function fixture(): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = `
    <div class="contact-form">
      <div id="BaseInputPhone" class="vue-phone-number-input maskInp flex maskInp_mini">
        <div class="select-country-container">
          <div class="country-selector">
            <input id="CountrySelector" name="callingCode" readonly placeholder="+974">
            <div class="country-selector__toggle"><svg></svg></div>
            <label class="country-selector__label"></label>
          </div>
        </div>
        <div class="flex-1"><div class="input-tel input-phone-number">
          <input id="InputTel" type="tel" data-local-phone-owner="accidents-quote" data-local-phone placeholder="0000 0000">
        </div></div>
        <div class="clear-host"></div>
        <div class="country-selector__list" style="display: none">
          <button type="button" tabindex="-1" class="country-selector__list__item selected">
            <div class="iti-flag-small iti-flag qa"></div>
            <div class="dots-text"> Qatar (‫قطر‬‎) </div>
            <span class="country-selector__list__item__calling-code"> +974 </span>
          </button>
          <button type="button" tabindex="-1" class="country-selector__list__item">
            <div class="iti-flag-small iti-flag ae"></div>
            <div class="dots-text"> United Arab Emirates </div>
            <span class="country-selector__list__item__calling-code"> +971 </span>
          </button>
        </div>
      </div>
    </div>
    <input class="outside" />`;
  return root;
}

const domDescribe = typeof document === "undefined" ? describe.skip : describe;

describe("accidents quote help phone pure contract", () => {
  it("uses the source QA mask, length predicate, and localized source errors", () => {
    expect(accidentsContactsPhonePlaceholder("qa")).toBe("0000 0000");
    expect(accidentsContactsPhoneEdit("33123456", 8, "qa")).toEqual({
      value: "3312 3456",
      caret: 9,
    });
    expect(accidentsContactsPhoneValid("3312 3456", "qa", "+974")).toBe(true);
    expect(accidentsContactsPhoneValid("3312 345", "qa", "+974")).toBe(false);
    expect(accidentsQuoteHelpPhoneCopy).toEqual({
      en: { empty: "Fill in the field", invalid: "Invalid format" },
      ar: { empty: "املأ الحقل", invalid: "صيغة غير صالحة" },
    });
  });

  it("keeps both native source templates at 243 country buttons", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = readTemplate(locale);
      expect(
        html.match(/country-selector__list__item(?:(?:"|\s))/g) ?? []
      ).toHaveLength(243);
      expect(html).toContain('id="CountrySelector"');
      expect(html).toContain('placeholder="+974"');
      expect(html).toContain("iti-flag-small iti-flag af");
    }
  });
});

domDescribe("accidents quote help phone DOM helper", () => {
  it("installs QA mini-mode state and selects a country from the source button", () => {
    const root = fixture();
    document.body.append(root);
    const base = root.querySelector<HTMLElement>("#BaseInputPhone")!;
    const country = root.querySelector<HTMLInputElement>("#CountrySelector")!;
    const phone = root.querySelector<HTMLInputElement>("#InputTel")!;
    const list = root.querySelector<HTMLElement>(".country-selector__list")!;
    const toggle = root.querySelector<HTMLElement>(
      ".country-selector__toggle"
    )!;
    const ae = root.querySelectorAll<HTMLButtonElement>(
      ".country-selector__list__item"
    )[1]!;
    const handle = installAccidentsQuoteHelpPhone(base, "en");

    expect(phone.placeholder).toBe("0000 0000");
    expect(country.value).toBe("+974");
    expect(country.dataset.countryIso).toBe("qa");
    expect(list.style.display).toBe("none");
    expect(list.classList.contains("has-calling-code")).toBe(false);
    expect(
      [...root.querySelectorAll(".country-selector__list__item")].every(
        button => (button as HTMLButtonElement).tabIndex === -1
      )
    ).toBe(true);

    phone.focus();
    click(toggle);
    expect(document.activeElement).toBe(country);
    expect(list.style.display).toBe("");
    click(ae);
    expect(country.value).toBe("+971");
    expect(country.dataset.countryIso).toBe("ae");
    expect(phone.placeholder).toBe(accidentsContactsPhonePlaceholder("ae"));
    expect(ae.classList.contains("selected")).toBe(true);

    handle.dispose();
    root.remove();
  });

  it("supports arrow, Enter, one-second typeahead, Escape, and outside focus", () => {
    const root = fixture();
    document.body.append(root);
    const base = root.querySelector<HTMLElement>("#BaseInputPhone")!;
    const country = root.querySelector<HTMLInputElement>("#CountrySelector")!;
    const list = root.querySelector<HTMLElement>(".country-selector__list")!;
    const toggle = root.querySelector<HTMLElement>(
      ".country-selector__toggle"
    )!;
    const outside = root.querySelector<HTMLInputElement>(".outside")!;
    const handle = installAccidentsQuoteHelpPhone(base, "en");
    let parentEscapes = 0;
    root.addEventListener("keydown", event => {
      if (event.key === "Escape") parentEscapes += 1;
    });

    click(toggle);
    key(country, "ArrowDown");
    expect(country.value).toBe("+971");
    expect(
      root.querySelector(".keyboard-selected.iti-flag") ??
        root.querySelector(".country-selector__list__item.keyboard-selected")
    ).not.toBeNull();
    key(country, "Enter");
    expect(country.value).toBe("+971");

    click(toggle);
    key(country, "u");
    expect(
      root
        .querySelector<HTMLButtonElement>(
          ".country-selector__list__item.keyboard-selected"
        )
        ?.querySelector(".iti-flag")?.className
    ).toContain("ae");
    key(country, "Enter");
    expect(country.value).toBe("+971");

    click(toggle);
    key(country, "Escape");
    expect(list.style.display).toBe("none");
    expect(parentEscapes).toBe(0);
    key(country, "Escape");
    expect(parentEscapes).toBe(1);

    click(toggle);
    outside.focus();
    expect(list.style.display).toBe("none");

    handle.dispose();
    root.remove();
  });

  it("masks input and shows the clear button only while focused and non-empty", () => {
    const root = fixture();
    document.body.append(root);
    const base = root.querySelector<HTMLElement>("#BaseInputPhone")!;
    const phone = root.querySelector<HTMLInputElement>("#InputTel")!;
    const handle = installAccidentsQuoteHelpPhone(base, "en");

    phone.focus();
    phone.value = "33123456";
    phone.setSelectionRange(8, 8);
    phone.dispatchEvent(new Event("input", { bubbles: true }));
    expect(phone.value).toBe("3312 3456");
    expect(base.classList.contains("focus")).toBe(true);
    expect(root.querySelector("[data-local-phone-clear]")).not.toBeNull();

    click(root.querySelector("[data-local-phone-clear]")!);
    expect(phone.value).toBe("");
    expect(root.querySelector("[data-local-phone-clear]")).toBeNull();
    phone.blur();
    expect(base.classList.contains("focus")).toBe(false);

    handle.dispose();
    root.remove();
  });

  it.each(["en", "ar"] as const)(
    "validates with %s source error copy and clears PII on reset/dispose",
    locale => {
      const root = fixture();
      document.body.append(root);
      const base = root.querySelector<HTMLElement>("#BaseInputPhone")!;
      const phone = root.querySelector<HTMLInputElement>("#InputTel")!;
      const country = root.querySelector<HTMLInputElement>("#CountrySelector")!;
      const list = root.querySelector<HTMLElement>(".country-selector__list")!;
      const handle = installAccidentsQuoteHelpPhone(base, locale);

      expect(handle.validate()).toBe(false);
      expect(
        root.querySelector<HTMLElement>(".error-input-message")?.textContent
      ).toContain(accidentsQuoteHelpPhoneCopy[locale].empty);
      phone.value = "123";
      phone.dispatchEvent(new Event("input", { bubbles: true }));
      expect(handle.validate()).toBe(false);
      expect(
        root.querySelector<HTMLElement>(".error-input-message")?.textContent
      ).toContain(accidentsQuoteHelpPhoneCopy[locale].invalid);
      expect(
        root
          .querySelector<HTMLElement>(".error-input-message")
          ?.getAttribute("data-v-2a99813f")
      ).toBe("");

      phone.value = "33123456";
      phone.setSelectionRange(8, 8);
      phone.dispatchEvent(new Event("input", { bubbles: true }));
      expect(handle.validate()).toBe(true);
      expect(root.querySelector(".error-input-message")).toBeNull();

      country.value = "+971";
      base.classList.add("focus", "error");
      click(root.querySelector<HTMLElement>(".country-selector__toggle")!);
      handle.reset();
      expect(phone.value).toBe("");
      expect(country.value).toBe("+974");
      expect(country.dataset.countryIso).toBe("qa");
      expect(phone.placeholder).toBe("0000 0000");
      expect(list.style.display).toBe("none");
      expect(base.classList.contains("focus")).toBe(false);
      expect(base.classList.contains("error")).toBe(false);
      expect(root.querySelector(".error-input-message")).toBeNull();

      phone.value = "33123456";
      handle.dispose();
      expect(phone.value).toBe("");
      expect(country.value).toBe("+974");
      expect(list.style.display).toBe("none");
      expect(base.classList.contains("focus")).toBe(false);
      expect(base.classList.contains("error")).toBe(false);
      root.remove();
    }
  );
});
