import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  accidentsContactsCountryFromButton,
  accidentsContactsNormalizeDigits,
  accidentsContactsPhoneEdit,
  accidentsContactsEmailEdit,
  accidentsContactsEmailValid,
  accidentsContactsPlansPath,
  installAccidentsContactsControls,
} from "./accidents-contacts";
import {
  clearAccidentsFlowSession,
  getAccidentsPrimary,
  saveAccidentsContacts,
} from "./accidents-flow-session";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

function click(element: Element): void {
  element.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true })
  );
}

function key(element: Element, keyName: string): void {
  element.dispatchEvent(
    new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: keyName,
    })
  );
}

function input(
  element: HTMLInputElement,
  value: string,
  caret = value.length
): void {
  element.value = value;
  element.setSelectionRange(caret, caret);
  element.dispatchEvent(
    new Event("input", { bubbles: true, cancelable: true })
  );
}

function fixture(): HTMLElement {
  const root = document.createElement("main");
  root.innerHTML = `
    <section class="pab-user-contacts">
      <section class="stepQuote">
        <div class="return_rr"><svg></svg></div>
        <form class="boxForm_step8" data-original-flow-form>
          <div class="inputList contact-form">
            <div class="contact-form">
              <div id="BaseInputPhone" class="vue-phone-number-input maskInp flex">
                <div class="select-country-container">
                  <div class="country-selector">
                    <input id="CountrySelector" placeholder="+974" readonly disabled
                      data-accidents-contacts-country>
                    <div class="country-selector__toggle"><svg></svg></div>
                  </div>
                </div>
                <div class="flex-1"><div class="input-tel input-phone-number">
                  <input id="InputTel" type="tel" placeholder="0000 0000" disabled
                    data-accidents-contacts-phone>
                </div></div>
                <div class="country-selector__list" style="display: none">
                  <div class="vue-recycle-scroller__item-wrapper">
                    <div class="vue-recycle-scroller__item-view">
                      <button type="button" tabindex="-1" class="country-selector__list__item selected">
                        <div class="iti-flag-small iti-flag qa"></div>
                        <div class="dots-text"> Qatar (‫قطر‬‎) </div>
                        <span class="country-selector__list__item__calling-code"> +974 </span>
                      </button>
                    </div>
                    <div class="vue-recycle-scroller__item-view">
                      <button type="button" tabindex="-1" class="country-selector__list__item">
                        <div class="iti-flag-small iti-flag ae"></div>
                        <div class="dots-text"> United Arab Emirates </div>
                        <span class="country-selector__list__item__calling-code"> +971 </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div class="placeholder-container"><input name="email" disabled
                data-accidents-contacts-email></div>
              <div class="promocodeApplyInput contact-form__promocode">
                <div class="promocodeApplyInput__header">
                  <div class="promocodeApplyInput__title">
                    <i class="promocodeApplyInput__icon"></i><span>Add Promo Code</span>
                  </div>
                </div>
              </div>
              <div class="checkbox-container"><input name="acceptCheck" type="checkbox" checked disabled
                data-accidents-contacts-accept></div>
            </div>
          </div>
          <button type="submit" class="mainBtn">Proceed</button>
        </form>
      </section>
    </section>
    <template data-accidents-contacts-promo data-locale="en">
      <div class="promocodeApplyInput contact-form__promocode">
        <div class="promocodeApplyInput__header"><div class="promocodeApplyInput__title">
          <i class="promocodeApplyInput__icon promocodeApplyInput__icon_show"></i><span>Add Promo Code</span>
        </div></div>
        <div class="promocodeApplyInput__input"><div class="promocodeApplyInput__wrapper-input">
          <input name="promocode" type="text" value="">
        </div></div>
      </div>
    </template>`;
  root.querySelector("main");
  return root;
}

describe("v43 contacts pure phone/country helpers", () => {
  it("normalizes ASCII, Arabic-Indic, and Persian digits without retaining punctuation", () => {
    expect(accidentsContactsNormalizeDigits("+٩٧٤ ١٢٣٤-۵۶۷۸")).toBe(
      "97412345678"
    );
    expect(accidentsContactsNormalizeDigits("abc")).toBe("");
    expect(accidentsContactsNormalizeDigits("١2٣٤")).toBe("1234");
  });

  it("keeps a caret measured in normalized prefix digits", () => {
    expect(accidentsContactsPhoneEdit("١٢-٣٤x", 5)).toEqual({
      value: "1234",
      caret: 4,
    });
    expect(accidentsContactsPhoneEdit("abc١٢", 2)).toEqual({
      value: "12",
      caret: 0,
    });
  });

  it("uses source email mask capacity and rejects single-label or dotted-invalid domains", () => {
    expect(accidentsContactsEmailEdit(" A+b@example.test ")).toBe(
      "A+b@example.test"
    );
    expect(accidentsContactsEmailEdit("a".repeat(101))).toHaveLength(100);
    expect(accidentsContactsEmailValid("A+b@example.test")).toBe(true);
    expect(accidentsContactsEmailValid("a@b")).toBe(false);
    expect(accidentsContactsEmailValid("a..b@example.test")).toBe(false);
  });

  it("keeps the captured 243-country source list and Qatar default available to the template", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(
        `../original-flows/accidents/${locale}-user-contacts.html`
      );
      expect(html.match(/country-selector__list__item(?:"|\s)/g)).toHaveLength(
        243
      );
      expect(html).toContain("iti-flag-small iti-flag af");
      expect(html).toContain('id="CountrySelector"');
      expect(html).toContain('placeholder="+974"');
      expect(html).toContain(
        "country-selector__list__item selected keyboard-selected"
      );
      expect(html).toContain('data-local-action="accidents-contacts-continue"');
    }
  });
});

describe("v44 contacts plans edge", () => {
  it.each(["ar", "en"] as const)(
    "returns the exact local %s payment-select-plan path without URL state",
    locale => {
      const path = accidentsContactsPlansPath(locale);
      expect(path).toBe(
        `/${locale}/personal-accident-insurance/payment-select-plan`
      );
      expect(path).not.toMatch(/[?#]/);
    }
  );
});

const domDescribe = typeof document === "undefined" ? describe.skip : describe;

beforeEach(clearAccidentsFlowSession);

domDescribe("v43 contacts DOM controller", () => {
  it("opens the native country list from its input or toggle and follows the selected button", () => {
    const root = fixture();
    document.body.appendChild(root);
    const navigate = vi.fn();
    const dispose = installAccidentsContactsControls(root, {
      locale: "en",
      route: "/en/personal-accident-insurance/user-contacts",
      navigate,
      onNotice: vi.fn(),
    });
    const list = root.querySelector<HTMLElement>(".country-selector__list")!;
    const selector = root.querySelector<HTMLElement>(".country-selector")!;
    const toggle = root.querySelector<HTMLElement>(
      ".country-selector__toggle"
    )!;
    const country = root.querySelector<HTMLInputElement>("#CountrySelector")!;
    const ae = root.querySelectorAll<HTMLButtonElement>(
      ".country-selector__list__item"
    )[1]!;

    expect(country.disabled).toBe(false);
    expect(country.readOnly).toBe(true);
    expect(list.style.display).toBe("none");
    click(selector);
    expect(list.style.display).toBe("none");
    click(country);
    expect(list.style.display).toBe("");
    click(country);
    expect(list.style.display).toBe("none");
    click(toggle);
    expect(list.style.display).toBe("");
    click(ae);
    expect(list.style.display).toBe("none");
    expect(country.placeholder).toBe("+971");
    expect(ae.classList.contains("selected")).toBe(true);

    dispose();
    root.remove();
  });

  it("normalizes phone input, opens the exact promo template, intercepts back, and clears private refs", () => {
    const root = fixture();
    document.body.appendChild(root);
    const navigate = vi.fn();
    const notices = vi.fn();
    const dispose = installAccidentsContactsControls(root, {
      locale: "en",
      route: "/en/personal-accident-insurance/user-contacts",
      navigate,
      onNotice: notices,
    });
    const phone = root.querySelector<HTMLInputElement>("#InputTel")!;
    const email = root.querySelector<HTMLInputElement>('input[name="email"]')!;
    const consent = root.querySelector<HTMLInputElement>(
      'input[name="acceptCheck"]'
    )!;
    const title = root.querySelector<HTMLElement>(
      ".promocodeApplyInput__title"
    )!;

    input(phone, "١٢-٣٤");
    expect(phone.value).toBe("1234");
    input(email, "private@example.test");
    consent.checked = false;
    click(title);
    expect(
      root.querySelector<HTMLInputElement>('input[name="promocode"]')
    ).not.toBeNull();
    expect(
      root.querySelector(".promocodeApplyInput__icon_show")
    ).not.toBeNull();
    expect(
      root.querySelector('[data-local-action="accidents-contacts-promo-apply"]')
    ).toBeNull();
    const oldPromo = root.querySelector<HTMLInputElement>(
      'input[name="promocode"]'
    )!;
    input(
      root.querySelector<HTMLInputElement>('input[name="promocode"]')!,
      "SAVE10"
    );
    click(
      root.querySelector<HTMLElement>(
        '[data-local-action="accidents-contacts-promo-apply"]'
      )!
    );
    expect(notices).toHaveBeenCalledOnce();
    click(root.querySelector<HTMLElement>(".promocodeApplyInput__title")!);
    expect(oldPromo.value).toBe("");
    expect(
      root.querySelector<HTMLInputElement>('input[name="promocode"]')
    ).toBeNull();
    click(root.querySelector<HTMLElement>(".promocodeApplyInput__title")!);
    expect(
      root.querySelector<HTMLInputElement>('input[name="promocode"]')!.value
    ).toBe("SAVE10");

    key(root.querySelector<HTMLElement>(".return_rr")!, "Enter");
    expect(navigate).toHaveBeenCalledWith(
      "/en/personal-accident-insurance/user-startdate"
    );

    dispose();
    expect(phone.value).toBe("");
    expect(email.value).toBe("");
    expect(consent.checked).toBe(true);
    dispose();
    root.remove();
  });

  it("closes country state on Escape/outside click and prevents generic form submission", () => {
    const root = fixture();
    document.body.appendChild(root);
    const onNotice = vi.fn();
    const dispose = installAccidentsContactsControls(root, {
      locale: "ar",
      route: "/ar/personal-accident-insurance/user-contacts",
      navigate: vi.fn(),
      onNotice,
    });
    const list = root.querySelector<HTMLElement>(".country-selector__list")!;
    click(root.querySelector<HTMLElement>(".country-selector__toggle")!);
    expect(list.style.display).toBe("");
    key(root, "Escape");
    expect(list.style.display).toBe("none");
    click(root.querySelector<HTMLElement>(".country-selector__toggle")!);
    click(document.body);
    expect(list.style.display).toBe("none");

    const form = root.querySelector<HTMLFormElement>("form")!;
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
    expect(onNotice).not.toHaveBeenCalled();
    dispose();
    root.remove();
  });

  it("does not navigate or notice when phone or email is invalid", () => {
    const root = fixture();
    document.body.appendChild(root);
    saveAccidentsContacts("en", "+974 1111 2222", "prior@example.test");
    const navigate = vi.fn();
    const onNotice = vi.fn();
    const dispose = installAccidentsContactsControls(root, {
      locale: "en",
      route: "/en/personal-accident-insurance/user-contacts",
      navigate,
      onNotice,
    });

    const phone = root.querySelector<HTMLInputElement>("#InputTel")!;
    const email = root.querySelector<HTMLInputElement>('input[name="email"]')!;
    input(phone, "12345678");
    input(email, "invalid");

    click(root.querySelector<HTMLButtonElement>("button.mainBtn")!);

    expect(navigate).not.toHaveBeenCalled();
    expect(onNotice).not.toHaveBeenCalled();
    expect(getAccidentsPrimary("en").phone).toBe("+974 1111 2222");
    expect(getAccidentsPrimary("en").email).toBe("prior@example.test");
    dispose();
    expect(phone.value).toBe("");
    expect(email.value).toBe("");
    root.remove();
  });

  it("navigates locally for valid contacts even when consent is unchecked and wipes held refs", () => {
    const root = fixture();
    document.body.appendChild(root);
    const navigate = vi.fn(() => {
      expect(getAccidentsPrimary("ar").phone).toBe("+971 501234567");
      expect(getAccidentsPrimary("ar").email).toBe("private@example.test");
    });
    const onNotice = vi.fn();
    const dispose = installAccidentsContactsControls(root, {
      locale: "ar",
      route: "/ar/personal-accident-insurance/user-contacts",
      navigate,
      onNotice,
    });
    const phone = root.querySelector<HTMLInputElement>("#InputTel")!;
    const email = root.querySelector<HTMLInputElement>('input[name="email"]')!;
    const consent = root.querySelector<HTMLInputElement>(
      'input[name="acceptCheck"]'
    )!;
    const ae = root.querySelectorAll<HTMLButtonElement>(
      ".country-selector__list__item"
    )[1]!;

    click(root.querySelector<HTMLElement>(".country-selector__toggle")!);
    click(ae);
    input(phone, "501234567");
    email.value = " private@example.test ";
    consent.checked = false;
    click(root.querySelector<HTMLButtonElement>("button.mainBtn")!);

    expect(navigate).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(
      "/ar/personal-accident-insurance/payment-select-plan"
    );
    expect(getAccidentsPrimary("ar").phone).toBe("+971 501234567");
    expect(getAccidentsPrimary("ar").email).toBe("private@example.test");
    expect(onNotice).not.toHaveBeenCalled();

    dispose();
    expect(phone.value).toBe("");
    expect(email.value).toBe("");
    expect(consent.checked).toBe(true);
    root.remove();
  });
});
