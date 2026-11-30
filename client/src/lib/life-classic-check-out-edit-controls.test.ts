import { describe, expect, it, vi } from "vitest";
import {
  filterLifeClassicBeneficiaryEmail,
  filterLifeClassicBeneficiaryFullName,
  maskLifeClassicBeneficiaryQid,
} from "./life-classic-beneficiary-info-controls";
import {
  installLifeClassicCheckOutEditControls,
  validateLifeClassicCheckOutEdit,
} from "./life-classic-check-out-edit-controls";
import { formatLifeClassicBirth } from "./life-classic-date-rules";
import { qatarCalendarToday } from "./life-classic-personal-reference";

type Listener = (event: any) => void;

type Rect = {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
};

class FakeDocument {
  activeElement: FakeElement | null = null;
  body = new FakeElement({}, this, "body");
  documentElement = { clientWidth: 1024 };
  defaultView = {
    innerWidth: 1024,
    innerHeight: 800,
  };
  listeners = new Map<string, Set<Listener>>();

  addEventListener(name: string, listener: Listener): void {
    const listeners = this.listeners.get(name) ?? new Set<Listener>();
    listeners.add(listener);
    this.listeners.set(name, listeners);
  }

  removeEventListener(name: string, listener: Listener): void {
    this.listeners.get(name)?.delete(listener);
  }
}

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];
  readonly listeners = new Map<string, Set<Listener>>();
  parent: FakeElement | null = null;
  hidden = false;
  checked = false;
  disabled = false;
  readOnly = false;
  maxLength = -1;
  value = "";
  textContent = "";
  selectionStart = 0;
  selectionEnd = 0;
  style = {
    overflow: "",
    top: "",
    left: "",
    width: "",
    maxHeight: "",
    setProperty: vi.fn(),
  } as any;

  constructor(
    attributes: Record<string, string> = {},
    public readonly ownerDocument: FakeDocument,
    public readonly tagName = "div"
  ) {
    Object.entries(attributes).forEach(([name, value]) => {
      this.attributes.set(name, value);
      if (name === "hidden") this.hidden = true;
      if (name === "value") this.value = value;
      if (name === "maxlength") this.maxLength = Number(value);
      if (name === "disabled") this.disabled = true;
      if (name === "readonly") this.readOnly = true;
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

  append<T extends FakeElement>(child: T): T {
    child.parent = this;
    this.children.push(child);
    return child;
  }

  contains(element: FakeElement | null): boolean {
    for (let current = element; current; current = current.parent)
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
    if (name === "disabled") this.disabled = true;
    if (name === "readonly") this.readOnly = true;
    if (name === "maxlength") this.maxLength = Number(value);
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
    if (name === "hidden") this.hidden = false;
    if (name === "disabled") this.disabled = false;
    if (name === "readonly") this.readOnly = false;
  }

  matches(selector: string): boolean {
    if (selector.includes(","))
      return selector.split(",").some(part => this.matches(part.trim()));
    selector = selector.replace(/:not\([^)]*\)/g, "");
    const classMatch = selector.match(/\.([\w-]+)/);
    if (
      classMatch &&
      !(this.getAttribute("class") ?? "").split(/\s+/).includes(classMatch[1])
    )
      return false;
    const tagMatch = selector.match(/^([a-z]+)/i);
    if (tagMatch && this.tagName !== tagMatch[1].toLowerCase()) return false;
    const attrs = [
      ...selector.matchAll(/\[([^\]=]+)(?:=["']([^"']*)["'])?\]/g),
    ];
    return attrs.every(
      ([, name, value]) =>
        this.hasAttribute(name) &&
        (value === undefined || this.getAttribute(name) === value)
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
    const descendants = this.children.flatMap(child => [
      child,
      ...child.querySelectorAll(selector),
    ]);
    return descendants.filter(child => child.matches(selector)) as T[];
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

  getBoundingClientRect(): Rect {
    return {
      top: 80,
      right: 900,
      bottom: 680,
      left: 80,
      width: 820,
      height: 600,
    };
  }

  getClientRects(): Rect[] {
    return this.hidden ? [] : [this.getBoundingClientRect()];
  }

  setSelectionRange(start: number, end: number): void {
    this.selectionStart = start;
    this.selectionEnd = end;
  }
}

function dispatch(
  root: FakeElement,
  name: string,
  target: FakeElement,
  props = {}
): any {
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

function input(document: FakeDocument, field: string, value = ""): FakeElement {
  return new FakeElement(
    { "data-local-checkout-edit-field": field, value },
    document,
    "input"
  );
}

function select(
  document: FakeDocument,
  kind: string,
  options: Array<[string, string]>
): FakeElement {
  const opener = new FakeElement(
    { "data-local-checkout-edit-select": kind },
    document,
    "button"
  );
  opener.append(
    new FakeElement({ "data-local-checkout-edit-label": kind }, document)
  );
  const menu = new FakeElement(
    { "data-local-checkout-edit-menu": kind, hidden: "" },
    document
  );
  menu.append(
    new FakeElement(
      { "data-local-checkout-edit-search": kind, maxlength: "60" },
      document,
      "input"
    )
  );
  options.forEach(([value, label]) =>
    menu.append(
      new FakeElement(
        {
          "data-local-checkout-edit-option": kind,
          "data-value": value,
          "data-label": label,
          "data-search-text": label,
          role: "option",
          tabindex: "-1",
        },
        document,
        "button"
      )
    )
  );
  opener.append(menu);
  return opener;
}

function fixture(): {
  root: FakeElement;
  dialog: FakeElement;
  forms: Record<"policyholder" | "beneficiary", FakeElement>;
  ownerOpener: FakeElement;
  beneficiaryOpener: FakeElement;
  close: FakeElement;
  save: FakeElement;
  leave: FakeElement;
  keep: FakeElement;
  discard: FakeElement;
  sourceSelect: FakeElement;
} {
  const document = new FakeDocument();
  const root = new FakeElement({}, document, "main");
  const dialog = root.append(
    new FakeElement(
      { "data-local-checkout-edit-dialog": "", hidden: "" },
      document
    )
  );
  dialog.append(
    new FakeElement({ "data-local-checkout-edit-title": "" }, document)
  );
  const close = dialog.append(
    new FakeElement(
      { "data-local-checkout-edit-close": "" },
      document,
      "button"
    )
  );
  dialog.append(
    new FakeElement({ "data-local-checkout-edit-backdrop": "" }, document)
  );
  const footer = dialog.append(
    new FakeElement({ "data-local-checkout-edit-footer": "" }, document)
  );
  const save = footer.append(
    new FakeElement({ "data-local-checkout-edit-save": "" }, document, "button")
  );
  const leave = dialog.append(
    new FakeElement(
      { "data-local-checkout-edit-leave": "", hidden: "" },
      document
    )
  );
  const keep = leave.append(
    new FakeElement({ "data-local-checkout-edit-keep": "" }, document, "button")
  );
  const discard = leave.append(
    new FakeElement(
      { "data-local-checkout-edit-discard": "" },
      document,
      "button"
    )
  );
  leave.append(
    new FakeElement(
      { "data-local-checkout-edit-leave-close": "" },
      document,
      "button"
    )
  );
  const forms = {} as Record<"policyholder" | "beneficiary", FakeElement>;
  let sourceSelect: FakeElement | null = null;
  const sourceOptions: Array<[string, string]> = [
    ["01", "Salary"],
    ["06", "Others"],
  ];
  for (const party of ["policyholder", "beneficiary"] as const) {
    const form = dialog.append(
      new FakeElement(
        { "data-local-checkout-edit-form": party, hidden: "" },
        document
      )
    );
    forms[party] = form;
    form
      .append(new FakeElement({ class: "ds-base-radio-button" }, document))
      .append(
        new FakeElement(
          {
            "data-local-checkout-edit-field": "gender",
            value: "1",
            type: "radio",
          },
          document,
          "input"
        )
      );
    form
      .append(new FakeElement({ class: "ds-base-radio-button" }, document))
      .append(
        new FakeElement(
          {
            "data-local-checkout-edit-field": "gender",
            value: "2",
            type: "radio",
          },
          document,
          "input"
        )
      );
    for (const field of party === "policyholder"
      ? [
          "fullName",
          "dob",
          "policyStartDate",
          "employer",
          "workAddress",
          "sourceDescription",
          "phone",
          "email",
        ]
      : ["fullName", "dob", "qid", "phone", "email"]) {
      const wrapper = form.append(
        new FakeElement({ class: "ds-base-input__wrapper" }, document)
      );
      wrapper.append(input(document, field));
    }
    if (party === "policyholder") {
      for (const [kind, options] of [
        ["maritalStatus", [["1", "Married"]]],
        ["nationality", [["144", "Qatari"]]],
        ["occupation", [["1", "Student"]]],
        ["sourceOfFund", sourceOptions],
      ] as Array<[string, Array<[string, string]>]>) {
        const opener = select(document, kind, options);
        form.append(opener);
        if (kind === "sourceOfFund") sourceSelect = opener;
      }
      form.append(
        new FakeElement(
          { "data-local-checkout-edit-source-description": "", hidden: "" },
          document
        )
      );
    } else {
      for (const [kind, options] of [
        ["relation", [["1", "Spouse"]]],
        ["countryOfResidence", [["144", "Qatar"]]],
        ["nationality", [["144", "Qatari"]]],
      ] as Array<[string, Array<[string, string]>]>)
        form.append(select(document, kind, options));
    }
    for (const field of [
      "gender",
      "fullName",
      "dob",
      "qid",
      "maritalStatus",
      "policyStartDate",
      "nationality",
      "occupation",
      "employer",
      "workAddress",
      "sourceOfFund",
      "sourceDescription",
      "relation",
      "countryOfResidence",
      "phone",
      "email",
    ])
      form.append(
        new FakeElement(
          { "data-local-checkout-edit-error": field, hidden: "" },
          document,
          "p"
        )
      );
  }
  const ownerOpener = new FakeElement({}, document, "button");
  const beneficiaryOpener = new FakeElement({}, document, "button");
  root.append(ownerOpener);
  root.append(beneficiaryOpener);
  return {
    root,
    dialog,
    forms,
    ownerOpener,
    beneficiaryOpener,
    close,
    save,
    leave,
    keep,
    discard,
    sourceSelect: sourceSelect!,
  };
}

function ownerValues() {
  const today = qatarCalendarToday();
  return {
    gender: "1",
    fullName: "Ali Ahmed",
    dob: "01/01/1991",
    maritalStatus: "Married",
    policyStartDate: formatLifeClassicBirth(today),
    nationality: "Qatari",
    occupation: "Student",
    employer: "Example employer",
    workAddress: "Doha",
    sourceOfFund: "Salary",
    sourceDescription: "",
    phone: "+974 3123 4567",
    email: "person@example.qa",
  };
}

describe("Classic checkout edit source contracts", () => {
  it("reuses source masks and validates locked DOB independently", () => {
    expect(maskLifeClassicBeneficiaryQid("٢١٢٣٤٥٦٧٨٩٠١٢")).toBe("21234567890");
    expect(filterLifeClassicBeneficiaryFullName("Ali_12 / أحمد-بن")).toBe(
      "Ali  أحمد-بن"
    );
    expect(filterLifeClassicBeneficiaryEmail(".local..part@.example.qa")).toBe(
      "local.part@example.qa"
    );
    expect(
      validateLifeClassicCheckOutEdit("beneficiary", {
        gender: "2",
        fullName: "Ali Ahmed",
        dob: "not-a-date",
        qid: "21234567890",
        relation: "Spouse",
        countryOfResidence: "Qatar",
        nationality: "Qatari",
        phone: "+974 3123 4567",
        email: "person@example.qa",
        selected: {
          relation: true,
          countryOfResidence: true,
          nationality: true,
        },
      })
    ).toEqual([]);
  });

  it("opens a party from committed display values, selects raw option keys, and saves locally", () => {
    const fixtureData = fixture();
    const onSave = vi.fn();
    const controller = installLifeClassicCheckOutEditControls(
      fixtureData.root as unknown as HTMLElement,
      {
        locale: "en",
        getValues: vi.fn(() => ownerValues()),
        onSave,
        onNotice: vi.fn(),
      }
    );
    expect(
      fixtureData.sourceSelect.querySelectorAll(
        '[data-local-checkout-edit-option="sourceOfFund"]'
      ).length
    ).toBe(2);
    controller.open(
      "policyholder",
      fixtureData.ownerOpener as unknown as HTMLElement
    );
    expect(fixtureData.dialog.hidden).toBe(false);
    expect(fixtureData.forms.policyholder.hidden).toBe(false);
    expect(fixtureData.forms.beneficiary.hidden).toBe(true);
    expect(
      fixtureData.forms.policyholder
        .querySelectorAll('[data-local-checkout-edit-field="gender"]')
        .map(input => input.value)
    ).toEqual(["1", "2"]);
    expect(
      fixtureData.forms.policyholder
        .querySelectorAll('[data-local-checkout-edit-field="gender"]')
        .map(input => input.checked)
    ).toEqual([true, false]);
    expect(
      fixtureData.forms.policyholder.querySelector(
        '[data-local-checkout-edit-field="dob"]'
      )!.value
    ).toContain("1991");
    expect(
      fixtureData.forms.policyholder.querySelector(
        '[data-local-checkout-edit-field="dob"]'
      )!.disabled
    ).toBe(true);
    expect(fixtureData.sourceSelect.getAttribute("data-selected-value")).toBe(
      "01"
    );

    dispatch(fixtureData.root, "click", fixtureData.sourceSelect);
    expect(
      fixtureData.sourceSelect.querySelector(
        '[data-local-checkout-edit-menu="sourceOfFund"]'
      )!.hidden
    ).toBe(false);
    const others = fixtureData.sourceSelect.querySelector(
      '[data-local-checkout-edit-option="sourceOfFund"][data-value="06"]'
    )!;
    dispatch(fixtureData.root, "click", others);
    expect(fixtureData.sourceSelect.getAttribute("data-selected-value")).toBe(
      "06"
    );
    expect(
      fixtureData.sourceSelect.querySelector(
        '[data-local-checkout-edit-label="sourceOfFund"]'
      )!.textContent
    ).toBe("Others");

    dispatch(fixtureData.root, "click", fixtureData.save);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0]).toBe("policyholder");
    expect(onSave.mock.calls[0][1]).toMatchObject({
      sourceOfFund: "Others",
      dob: "01/01/1991",
    });
    expect(fixtureData.dialog.hidden).toBe(true);
    controller.cleanup();
  });

  it("defaults only to today and rejects incomplete manual policy dates without saving an older model", () => {
    const f = fixture();
    const onSave = vi.fn();
    const controller = installLifeClassicCheckOutEditControls(
      f.root as unknown as HTMLElement,
      {
        locale: "en",
        getValues: () => ({ ...ownerValues(), policyStartDate: "" }),
        onSave,
        onNotice: vi.fn(),
      }
    );
    controller.open("policyholder", f.ownerOpener as unknown as HTMLElement);
    const date = f.forms.policyholder.querySelector(
      '[data-local-checkout-edit-field="policyStartDate"]'
    )!;
    expect(date.value).not.toBe("");
    date.value = "12x";
    dispatch(f.root, "input", date);
    expect(date.value).toBe("12");
    dispatch(f.root, "change", date);
    dispatch(f.root, "click", f.save);
    expect(onSave).not.toHaveBeenCalled();
    date.value = formatLifeClassicBirth(qatarCalendarToday());
    dispatch(f.root, "input", date);
    dispatch(f.root, "change", date);
    dispatch(f.root, "click", f.save);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][1].policyStartDate).toBe(
      formatLifeClassicBirth(qatarCalendarToday())
    );
    controller.cleanup();
    expect(
      f.forms.policyholder
        .querySelectorAll('[data-local-checkout-edit-field="gender"]')
        .map(input => input.value)
    ).toEqual(["1", "2"]);
  });

  it("uses inclusive today through today+364 and does not require the Others description", () => {
    const today = qatarCalendarToday();
    const max = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 364
    );
    const tooLate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 365
    );
    expect(
      validateLifeClassicCheckOutEdit(
        "policyholder",
        {
          ...ownerValues(),
          policyStartDate: formatLifeClassicBirth(max),
          sourceOfFund: "Others",
          sourceDescription: "",
        },
        "en",
        today
      )
    ).toEqual([]);
    expect(
      validateLifeClassicCheckOutEdit(
        "policyholder",
        { ...ownerValues(), policyStartDate: formatLifeClassicBirth(tooLate) },
        "en",
        today
      )
    ).toEqual(["policyStartDate"]);
  });

  it("does not open Leave when the shared calendar already consumed Escape", () => {
    const f = fixture();
    const controller = installLifeClassicCheckOutEditControls(
      f.root as unknown as HTMLElement,
      {
        locale: "en",
        getValues: () => ownerValues(),
        onSave: vi.fn(),
        onNotice: vi.fn(),
      }
    );
    controller.open("policyholder", f.ownerOpener as unknown as HTMLElement);
    dispatch(f.root, "keydown", f.close, {
      key: "Escape",
      defaultPrevented: true,
    });
    expect(f.leave.hidden).toBe(true);
    dispatch(f.root, "keydown", f.close, {
      key: "Escape",
      defaultPrevented: false,
    });
    expect(f.leave.hidden).toBe(false);
    controller.cleanup();
  });

  it("always prompts on normal close, keeps drafts, discards drafts, and restores cleanup state", () => {
    const fixtureData = fixture();
    const controller = installLifeClassicCheckOutEditControls(
      fixtureData.root as unknown as HTMLElement,
      {
        locale: "en",
        getValues: vi.fn(() => ownerValues()),
        onSave: vi.fn(),
        onNotice: vi.fn(),
      }
    );
    controller.open(
      "policyholder",
      fixtureData.ownerOpener as unknown as HTMLElement
    );
    const name = fixtureData.forms.policyholder.querySelector(
      '[data-local-checkout-edit-field="fullName"]'
    )!;
    name.value = "Changed Person";
    dispatch(fixtureData.root, "click", fixtureData.close);
    expect(fixtureData.leave.hidden).toBe(false);
    dispatch(fixtureData.root, "click", fixtureData.keep);
    expect(fixtureData.leave.hidden).toBe(true);
    expect(name.value).toBe("Changed Person");
    dispatch(fixtureData.root, "click", fixtureData.close);
    dispatch(fixtureData.root, "click", fixtureData.discard);
    expect(fixtureData.dialog.hidden).toBe(true);
    expect(name.value).toBe("");
    expect(fixtureData.root.listeners.get("click")?.size).toBe(1);
    controller.cleanup();
    expect(fixtureData.root.listeners.get("click")?.size).toBe(0);
    expect(fixtureData.dialog.ownerDocument.body.style.overflow).toBe("");
  });
});
