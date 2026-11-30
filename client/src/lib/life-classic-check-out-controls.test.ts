import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearLifeClassicCheckOutPreview,
  consumeLifeClassicCheckOutPreview,
  stageLifeClassicCheckOutPreview,
} from "./life-classic-check-out-preview";
import {
  formatLifeClassicCheckOutDate,
  getLifeClassicCheckOutPaymentState,
  installLifeClassicCheckOutControls,
  lifeClassicCheckOutPolicyholderDefault,
} from "./life-classic-check-out-controls";

type Listener = (event: any) => void;

type FakeDocument = {
  activeElement: FakeElement | null;
  defaultView: {
    matchMedia: (query: string) => FakeMediaQuery;
  };
};

type FakeMediaQuery = {
  matches: boolean;
  addEventListener: (name: string, listener: Listener) => void;
  removeEventListener: (name: string, listener: Listener) => void;
  emit: () => void;
};

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];
  readonly listeners = new Map<string, Set<Listener>>();
  parent: FakeElement | null = null;
  ownerDocument: FakeDocument;
  textContent = "";
  hidden = false;
  checked = false;
  disabled = false;
  value = "";
  scrollIntoView = vi.fn();

  constructor(
    attributes: Record<string, string> = {},
    document?: FakeDocument,
    public readonly tagName = "div"
  ) {
    this.ownerDocument =
      document ??
      ({
        activeElement: null,
        defaultView: undefined,
      } as unknown as FakeDocument);
    this.value = attributes.value ?? "";
    Object.entries(attributes).forEach(([name, value]) => {
      this.attributes.set(name, value);
      if (name === "hidden") this.hidden = true;
    });
  }

  get dataset(): Record<string, string> {
    return Object.fromEntries(
      [...this.attributes]
        .filter(([name]) => name.startsWith("data-"))
        .map(([name, value]) => [
          name
            .slice(5)
            .replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()),
          value,
        ])
    );
  }

  get classList() {
    return {
      toggle: (name: string, force?: boolean) => {
        const names = new Set(
          (this.getAttribute("class") ?? "").split(/\s+/).filter(Boolean)
        );
        const enabled = force ?? !names.has(name);
        if (enabled) names.add(name);
        else names.delete(name);
        this.setAttribute("class", [...names].join(" "));
        return enabled;
      },
      contains: (name: string) =>
        (this.getAttribute("class") ?? "").split(/\s+/).includes(name),
    };
  }

  append<T extends FakeElement>(child: T): T {
    child.parent = this;
    child.ownerDocument = this.ownerDocument;
    this.children.push(child);
    return child;
  }

  contains(element: FakeElement): boolean {
    for (
      let current: FakeElement | null = element;
      current;
      current = current.parent
    )
      if (current === this) return true;
    return false;
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
    if (name === "hidden") this.hidden = true;
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
    if (name === "hidden") this.hidden = false;
  }

  matches(selector: string): boolean {
    if (selector === "*") return true;
    if (selector === ".payment-block__options")
      return (
        this.getAttribute("class")
          ?.split(/\s+/)
          .includes("payment-block__options") ?? false
      );
    if (selector.startsWith("main["))
      return (
        this.tagName === "main" &&
        this.getAttribute("data-product-id") === "life-classic-flow-check-out"
      );
    if (selector.startsWith("#"))
      return this.getAttribute("id") === selector.slice(1);
    const tagWithAttribute = selector.match(/^(button|input)(\[.+\])$/);
    if (tagWithAttribute)
      return (
        this.tagName === tagWithAttribute[1] &&
        this.matches(tagWithAttribute[2])
      );
    const attribute = selector.match(/^\[([^\]=]+)(?:=["']([^"']*)["'])?\]$/);
    if (!attribute) return false;
    return (
      this.hasAttribute(attribute[1]) &&
      (attribute[2] === undefined ||
        this.getAttribute(attribute[1]) === attribute[2])
    );
  }

  closest(selector: string): FakeElement | null {
    for (
      let current: FakeElement | null = this;
      current;
      current = current.parent
    )
      if (current.matches(selector)) return current;
    return null;
  }

  querySelectorAll<T extends FakeElement = FakeElement>(selector: string): T[] {
    const all = this.children.flatMap(child => [
      child,
      ...child.querySelectorAll(selector === "*" ? "*" : "*"),
    ]);
    return all.filter(child => child.matches(selector)) as T[];
  }

  querySelector<T extends FakeElement = FakeElement>(
    selector: string
  ): T | null {
    return this.querySelectorAll<T>(selector)[0] ?? null;
  }

  addEventListener(name: string, listener: Listener): void {
    const listeners = this.listeners.get(name) ?? new Set<Listener>();
    listeners.add(listener);
    this.listeners.set(name, listeners);
  }

  removeEventListener(name: string, listener: Listener): void {
    this.listeners.get(name)?.delete(listener);
  }

  focus(): void {
    this.ownerDocument.activeElement = this;
  }
}

function createMediaQuery(matches: boolean): FakeMediaQuery {
  const listeners = new Set<Listener>();
  return {
    matches,
    addEventListener: (_name, listener) => listeners.add(listener),
    removeEventListener: (_name, listener) => listeners.delete(listener),
    emit: () => listeners.forEach(listener => listener({ matches })),
  };
}

function dispatch(
  root: FakeElement,
  name: string,
  target: FakeElement,
  props = {}
) {
  const event = {
    target,
    key: undefined,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    stopImmediatePropagation: vi.fn(),
    ...props,
  };
  root.listeners.get(name)?.forEach(listener => listener(event));
  return event;
}

const preview = {
  gender: "1" as const,
  fullName: "<Beneficiary> Person",
  dob: "01/01/1991",
  qid: "21234567890",
  relation: "Spouse",
  countryOfResidence: "Qatar",
  nationality: "Qatari",
  phone: "+974 3123 4567",
  email: "beneficiary@example.invalid",
};

function fixture(mobile = false) {
  const media = createMediaQuery(mobile);
  const document = {
    activeElement: null as FakeElement | null,
    defaultView: { matchMedia: vi.fn(() => media) },
  };
  const root = new FakeElement(
    { "data-product-id": "life-classic-flow-check-out" },
    document,
    "main"
  );
  const policyholderToggle = root.append(
    new FakeElement({
      "data-local-checkout-toggle": "policyholder",
    })
  );
  const beneficiaryToggle = root.append(
    new FakeElement({
      "data-local-checkout-toggle": "beneficiary",
    })
  );
  const policyholderPanel = root.append(
    new FakeElement({
      "data-local-checkout-panel": "policyholder",
    })
  );
  const beneficiaryPanel = root.append(
    new FakeElement({
      "data-local-checkout-panel": "beneficiary",
    })
  );
  const policyholderName = root.append(
    new FakeElement({
      "data-local-checkout-name": "policyholder",
      "data-private": "original",
    })
  );
  const beneficiaryName = root.append(
    new FakeElement({
      "data-local-checkout-name": "beneficiary",
    })
  );
  const ownerQid = root.append(
    new FakeElement({
      "data-local-checkout-value": "policyholder.qid",
    })
  );
  ownerQid.textContent = "owner-secret";
  const beneficiaryValues = Object.fromEntries(
    [
      "gender",
      "qid",
      "dob",
      "relation",
      "countryOfResidence",
      "nationality",
      "phone",
      "email",
    ].map(field => [
      field,
      root.append(
        new FakeElement({ "data-local-checkout-value": `beneficiary.${field}` })
      ),
    ])
  ) as Record<string, FakeElement>;
  const cover = root.append(
    new FakeElement({ "data-local-checkout-cover": "sudden" })
  );
  const coverPanel = root.append(
    new FakeElement({ "data-local-checkout-cover-panel": "sudden" })
  );
  const termsError = root.append(
    new FakeElement({ "data-local-checkout-error": "terms" })
  );
  const paymentError = root.append(
    new FakeElement({ "data-local-checkout-error": "payment" })
  );
  const dc = root.append(
    new FakeElement(
      { "data-local-checkout-payment": "", value: "DC" },
      document,
      "input"
    )
  );
  const cc = root.append(
    new FakeElement(
      { "data-local-checkout-payment": "", value: "CC" },
      document,
      "input"
    )
  );
  const terms = root.append(
    new FakeElement({ "data-local-checkout-terms": "" }, document, "input")
  );
  const debitReady = root.append(
    new FakeElement({ "data-local-checkout-debit-ready": "" })
  );
  const creditReady = root.append(
    new FakeElement({ "data-local-checkout-credit-ready": "" })
  );
  const pay = root.append(new FakeElement({ "data-local-checkout-pay": "" }));
  const mobilePay = root.append(
    new FakeElement({ "data-local-checkout-mobile-pay": "" })
  );
  const paymentOptions = root.append(
    new FakeElement({ class: "payment-block__options" })
  );
  const sdk = root.append(
    new FakeElement({ id: "buttonPaymentListContainer" })
  );
  const paymentTerms = root.append(
    new FakeElement({ "data-local-checkout-open-terms": "payment" })
  );
  const insuranceTerms = root.append(
    new FakeElement({ "data-local-checkout-open-terms": "insurance" })
  );
  const edit = root.append(
    new FakeElement({ "data-local-checkout-edit": "beneficiary" })
  );
  const back = root.append(new FakeElement({ "data-local-checkout-back": "" }));
  const dialog = root.append(
    new FakeElement({
      "data-local-checkout-terms-dialog": "",
      hidden: "",
      "aria-hidden": "true",
    })
  );
  const closeDialog = dialog.append(
    new FakeElement(
      { "data-local-checkout-close-terms": "" },
      document,
      "button"
    )
  );
  dialog.append(
    new FakeElement({ "data-local-checkout-terms-content": "" })
  ).textContent = "Static source terms";

  const context = {
    locale: "en" as const,
    route: "/en/life-classic/flow/check-out",
    navigate: vi.fn(),
    onNotice: vi.fn(),
  };
  return {
    root,
    media,
    context,
    policyholderToggle,
    beneficiaryToggle,
    policyholderPanel,
    beneficiaryPanel,
    policyholderName,
    beneficiaryName,
    ownerQid,
    beneficiaryValues,
    cover,
    coverPanel,
    termsError,
    paymentError,
    dc,
    cc,
    terms,
    debitReady,
    creditReady,
    pay,
    mobilePay,
    paymentOptions,
    sdk,
    paymentTerms,
    insuranceTerms,
    edit,
    back,
    dialog,
    closeDialog,
  };
}

afterEach(() => clearLifeClassicCheckOutPreview());

describe("Life Classic checkout pure contracts", () => {
  it("uses source desktop/mobile policyholder defaults", () => {
    expect(lifeClassicCheckOutPolicyholderDefault(false)).toBe(true);
    expect(lifeClassicCheckOutPolicyholderDefault(true)).toBe(false);
  });

  it("formats strict DD/MM/YYYY as source short-month date with Latin digits", () => {
    expect(formatLifeClassicCheckOutDate("en", "01/01/1991")).toBe(
      "01 Jan 1991"
    );
    expect(formatLifeClassicCheckOutDate("ar", "01/01/1991")).toContain(
      "يناير"
    );
    expect(formatLifeClassicCheckOutDate("ar", "01/01/1991")).toMatch(/^01 /);
    expect(formatLifeClassicCheckOutDate("ar", "01/01/1991")).not.toMatch(
      /[٠-٩]/
    );
    expect(formatLifeClassicCheckOutDate("en", "31/02/1991")).toBe("");
  });

  it("derives selection plus consent without payment side effects", () => {
    expect(getLifeClassicCheckOutPaymentState(null, false)).toMatchObject({
      paymentUi: "idle",
      canPay: false,
      debitReady: false,
      creditReady: false,
    });
    expect(getLifeClassicCheckOutPaymentState("DC", true)).toMatchObject({
      paymentUi: "ready",
      canPay: true,
      debitReady: true,
      creditReady: false,
    });
    expect(getLifeClassicCheckOutPaymentState("CC", true)).toMatchObject({
      paymentUi: "ready",
      canPay: true,
      debitReady: false,
      creditReady: true,
    });
  });
});

describe("Life Classic checkout DOM privacy and local UI", () => {
  it("enables only owned method radios even when generic safety classified the Credit card label", () => {
    const f = fixture(false);
    f.dc.disabled = true;
    f.cc.disabled = true;
    f.cc.setAttribute("aria-disabled", "true");
    const cleanup = installLifeClassicCheckOutControls(
      f.root as unknown as HTMLElement,
      f.context
    );
    expect(f.dc.disabled).toBe(false);
    expect(f.cc.disabled).toBe(false);
    expect(f.cc.getAttribute("aria-disabled")).toBeNull();
    f.cc.checked = true;
    dispatch(f.root, "change", f.cc);
    f.terms.checked = true;
    dispatch(f.root, "change", f.terms);
    expect(f.creditReady.hidden).toBe(false);
    expect(f.debitReady.hidden).toBe(false);
    expect(f.terms.disabled).toBe(false);
    cleanup();
    expect(f.dc.disabled).toBe(true);
    expect(f.cc.disabled).toBe(true);
    expect(f.cc.getAttribute("aria-disabled")).toBe("true");
  });

  it("shows only the one-use beneficiary preview and keeps owner values blank", () => {
    stageLifeClassicCheckOutPreview("en", preview);
    const f = fixture(false);
    const cleanup = installLifeClassicCheckOutControls(
      f.root as unknown as HTMLElement,
      f.context
    );

    expect(f.beneficiaryName.textContent).toBe("<Beneficiary> Person");
    expect(f.ownerQid.textContent).toBe("");
    expect(f.beneficiaryValues.qid.textContent).toBe(preview.qid);
    expect(f.beneficiaryValues.dob.textContent).toBe("01 Jan 1991");
    expect(f.policyholderName.textContent).toBe("");
    expect(f.beneficiaryName.getAttribute("data-private")).toBe("true");
    expect(f.beneficiaryName.getAttribute("data-hj-suppress")).toBe("");
    expect(f.policyholderPanel.hidden).toBe(false);
    expect(f.beneficiaryPanel.hidden).toBe(true);
    expect(consumeLifeClassicCheckOutPreview("en")).toBeNull();

    dispatch(f.root, "click", f.beneficiaryToggle);
    expect(f.beneficiaryPanel.hidden).toBe(false);
    dispatch(f.root, "click", f.cover);
    expect(f.cover.getAttribute("aria-expanded")).toBe("true");
    expect(f.coverPanel.hidden).toBe(false);

    cleanup();
    expect(f.beneficiaryName.textContent).toBe("");
    expect(f.beneficiaryValues.qid.textContent).toBe("");
    expect(f.ownerQid.textContent).toBe("");
    expect(f.beneficiaryToggle.getAttribute("aria-expanded")).toBe("false");
    expect(f.cover.getAttribute("aria-expanded")).toBe("false");
    expect(f.policyholderName.getAttribute("data-private")).toBe("original");
    expect(f.root.listeners.get("click")?.size).toBe(0);
    expect(f.root.listeners.get("keydown")?.size).toBe(0);
  });

  it("keeps mobile cards closed, turns arrow/edit into an honest boundary, and scrolls summary pay", () => {
    const f = fixture(true);
    const cleanup = installLifeClassicCheckOutControls(
      f.root as unknown as HTMLElement,
      f.context
    );
    expect(f.policyholderPanel.hidden).toBe(true);
    expect(f.beneficiaryPanel.hidden).toBe(true);
    expect(f.mobilePay.hidden).toBe(false);

    dispatch(f.root, "click", f.beneficiaryToggle);
    expect(f.beneficiaryPanel.hidden).toBe(true);
    expect(f.context.onNotice).toHaveBeenCalledWith(
      expect.stringContaining("not connected")
    );
    dispatch(f.root, "click", f.edit);
    expect(f.context.onNotice).toHaveBeenCalledTimes(2);
    dispatch(f.root, "click", f.mobilePay);
    expect(f.paymentOptions.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      inline: "nearest",
    });
    cleanup();
  });

  it("keeps payment local, keeps terms editable with a visible pay action for accepted credit, and opens only parent static terms dialog", () => {
    const f = fixture(false);
    const cleanup = installLifeClassicCheckOutControls(
      f.root as unknown as HTMLElement,
      f.context
    );

    dispatch(f.root, "click", f.pay);
    expect(f.termsError.textContent).toBe("Fill in the field");
    expect(f.context.onNotice).not.toHaveBeenCalled();

    f.dc.checked = true;
    dispatch(f.root, "change", f.dc);
    expect(f.termsError.hidden).toBe(false);
    expect(f.terms.getAttribute("aria-invalid")).toBe("true");
    expect(f.terms.classList.contains("ds-base-checkbox__input--error")).toBe(
      true
    );
    f.terms.checked = true;
    dispatch(f.root, "change", f.terms);
    expect(f.termsError.hidden).toBe(true);
    expect(f.debitReady.hidden).toBe(false);
    expect(f.creditReady.hidden).toBe(true);
    expect(f.terms.disabled).toBe(false);
    dispatch(f.root, "click", f.pay);
    expect(f.context.onNotice).toHaveBeenCalledWith(
      expect.stringContaining("no payment was submitted")
    );

    f.cc.checked = true;
    dispatch(f.root, "change", f.cc);
    expect(f.creditReady.hidden).toBe(false);
    expect(f.debitReady.hidden).toBe(false);
    expect(f.terms.disabled).toBe(false);
    f.terms.checked = false;
    dispatch(f.root, "change", f.terms);
    expect(f.debitReady.hidden).toBe(true);
    f.terms.checked = true;
    dispatch(f.root, "change", f.terms);
    f.dc.checked = true;
    dispatch(f.root, "change", f.dc);
    expect(f.terms.disabled).toBe(false);

    const staticContent = f.dialog.children[0].textContent;
    dispatch(f.root, "click", f.paymentTerms);
    expect(f.dialog.hidden).toBe(false);
    expect(f.root.ownerDocument.activeElement).toBe(f.closeDialog);
    expect(f.dialog.children[0].textContent).toBe(staticContent);
    dispatch(f.root, "keydown", f.dialog, { key: "Escape" });
    expect(f.dialog.hidden).toBe(true);
    expect(f.root.ownerDocument.activeElement).toBe(f.paymentTerms);
    dispatch(f.root, "click", f.insuranceTerms);
    expect(f.context.onNotice).toHaveBeenCalledWith(
      expect.stringContaining("Insurance terms")
    );
    expect(f.sdk.children).toHaveLength(0);
    cleanup();
    expect(f.terms.getAttribute("aria-invalid")).toBeNull();
    expect(f.terms.classList.contains("ds-base-checkbox__input--error")).toBe(
      false
    );
  });

  it("routes back to beneficiary and clears a pending handoff when checkout is left", () => {
    stageLifeClassicCheckOutPreview("en", preview);
    const f = fixture(false);
    const cleanup = installLifeClassicCheckOutControls(
      f.root as unknown as HTMLElement,
      f.context
    );
    dispatch(f.root, "click", f.back);
    expect(f.context.navigate).toHaveBeenCalledWith(
      "/en/life-classic/flow/beneficiary-info"
    );
    cleanup();

    stageLifeClassicCheckOutPreview("en", preview);
    const other = fixture(false);
    installLifeClassicCheckOutControls(other.root as unknown as HTMLElement, {
      ...other.context,
      route: "/en/life-classic/flow/beneficiary-info",
    });
    expect(consumeLifeClassicCheckOutPreview("en")).toBeNull();
  });
});
