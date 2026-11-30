import { describe, expect, it } from "vitest";
import {
  resetVisitorHolderGender,
  syncVisitorHolderGenderRadio,
  syncVisitorHolderInputFocus,
  syncVisitorHolderInputValid,
  visitorHolderShowsValid,
} from "./visitor-holder-native-state";

function radio(initialChecked = false) {
  const tokens = new Set<string>();
  const attributes = new Map<string, string>();
  const field = {
    value: "",
    checked: initialChecked,
    closest: () => ({
      classList: {
        toggle: (name: string, active: boolean) => {
          if (active) tokens.add(name);
          else tokens.delete(name);
        },
      },
    }),
    setAttribute: (name: string, value: string) => attributes.set(name, value),
  } as unknown as HTMLInputElement;
  return { field, tokens, attributes };
}

type FakeClassList = {
  tokens: Set<string>;
  toggle: (name: string, active: boolean) => void;
  contains: (name: string) => boolean;
};

type FakeNode = {
  tagName: string;
  className: string;
  classList: FakeClassList;
  attributes: Map<string, string>;
  children: FakeNode[];
  parentElement: FakeNode | null;
  style: { cssText: string };
  setAttribute: (name: string, value: string) => void;
  hasAttribute: (name: string) => boolean;
  append: (...nodes: FakeNode[]) => void;
  remove: () => void;
  querySelector: (selector: string) => FakeNode | null;
};

function fakeClassList(initial = ""): FakeClassList {
  const tokens = new Set(initial.split(/\s+/).filter(Boolean));
  return {
    tokens,
    toggle: (name, active) => {
      if (active) tokens.add(name);
      else tokens.delete(name);
    },
    contains: name => tokens.has(name),
  };
}

function fakeNode(tagName: string, className = ""): FakeNode {
  const node = {
    tagName,
    className,
    classList: fakeClassList(className),
    attributes: new Map<string, string>(),
    children: [],
    parentElement: null,
    style: { cssText: "" },
    setAttribute: (name: string, value: string) => {
      node.attributes.set(name, value);
    },
    hasAttribute: (name: string) => node.attributes.has(name),
    append: (...nodes: FakeNode[]) => {
      nodes.forEach(child => {
        child.parentElement = node;
        node.children.push(child);
      });
    },
    remove: () => {
      const parent = node.parentElement;
      if (!parent) return;
      parent.children = parent.children.filter(child => child !== node);
      node.parentElement = null;
    },
    querySelector: (selector: string) => {
      const matches = (candidate: FakeNode): boolean =>
        selector === "svg"
          ? candidate.tagName === "svg"
          : selector === ".ds-base-input__content-after"
            ? candidate.className
                .split(/\s+/)
                .includes("ds-base-input__content-after")
            : selector === "[data-local-holder-valid-icon]"
              ? candidate.attributes.has("data-local-holder-valid-icon")
              : selector === "[data-local-holder-valid-slot]"
                ? candidate.attributes.has("data-local-holder-valid-slot")
                : false;
      const find = (candidate: FakeNode): FakeNode | null => {
        for (const child of candidate.children) {
          if (matches(child)) return child;
          const nested = find(child);
          if (nested) return nested;
        }
        return null;
      };
      return find(node);
    },
  } as FakeNode;
  return node;
}

function fakeDocument(): Document {
  const createElement = (tagName: string): FakeNode => {
    if (tagName !== "template") return fakeNode(tagName);
    const template = fakeNode("template") as FakeNode & {
      content: FakeNode;
      innerHTML: string;
    };
    const content = fakeNode("#document-fragment");
    Object.defineProperty(template, "content", { value: content });
    Object.defineProperty(template, "innerHTML", {
      set: (value: string) => {
        content.children = [];
        if (value.includes("<svg")) content.append(fakeNode("svg"));
      },
    });
    return template;
  };
  return { createElement } as unknown as Document;
}

function input(value: string) {
  const wrapper = fakeNode("div", "ds-base-input__wrapper");
  const fieldClasses = fakeClassList();
  const field = {
    value,
    classList: fieldClasses,
    ownerDocument: fakeDocument(),
    closest: (selector: string) =>
      selector === ".ds-base-input__wrapper" ? wrapper : null,
  } as unknown as HTMLInputElement;
  return { field, wrapper, fieldClasses };
}

describe("visitor holder native radio state", () => {
  it("restores enum values and the source default after cleanup blanked both radios", () => {
    const male = radio();
    const female = radio();
    resetVisitorHolderGender(male.field, female.field);
    expect(male.field.value).toBe("1");
    expect(female.field.value).toBe("2");
    expect(male.field.checked).toBe(true);
    expect(female.field.checked).toBe(false);
    expect(male.tokens.has("ds-base-radio-button--checked")).toBe(true);
    expect(female.tokens.has("ds-base-radio-button--checked")).toBe(false);
  });

  it("synchronizes the real native label class and accessibility on selection", () => {
    const male = radio();
    const female = radio();
    resetVisitorHolderGender(male.field, female.field);
    male.field.checked = false;
    female.field.checked = true;
    syncVisitorHolderGenderRadio(male.field);
    syncVisitorHolderGenderRadio(female.field);
    expect(male.tokens.has("ds-base-radio-button--checked")).toBe(false);
    expect(female.tokens.has("ds-base-radio-button--checked")).toBe(true);
    expect(male.attributes.get("aria-checked")).toBe("false");
    expect(female.attributes.get("aria-checked")).toBe("true");
  });

  it("starts clean again after a previous local female choice was removed", () => {
    const male = radio(false);
    const female = radio(true);
    resetVisitorHolderGender(male.field, female.field);
    expect(male.field.checked).toBe(true);
    expect(female.field.checked).toBe(false);
  });
});

describe("visitor holder native input state", () => {
  it("shows valid only for a non-empty, valid, unfocused value", () => {
    expect(visitorHolderShowsValid("", true, false)).toBe(false);
    expect(visitorHolderShowsValid("Alice", false, false)).toBe(false);
    expect(visitorHolderShowsValid("Alice", true, true)).toBe(false);
    expect(visitorHolderShowsValid("Alice", true, false)).toBe(true);
  });

  it("toggles focus classes on both the source wrapper and native field", () => {
    const { field, wrapper, fieldClasses } = input("Alice");
    syncVisitorHolderInputFocus(field, true);
    expect(wrapper.classList.contains("ds-base-input__wrapper--focus")).toBe(
      true
    );
    expect(fieldClasses.tokens.has("ds-base-input__field--focus")).toBe(true);

    syncVisitorHolderInputFocus(field, false);
    expect(wrapper.classList.contains("ds-base-input__wrapper--focus")).toBe(
      false
    );
    expect(fieldClasses.tokens.has("ds-base-input__field--focus")).toBe(false);
  });

  it("adds and removes the original check icon through the valid slot", () => {
    const { field, wrapper } = input("Alice");
    syncVisitorHolderInputValid(field, true);
    expect(wrapper.classList.contains("ds-base-input__wrapper--valid")).toBe(
      true
    );
    const icon = wrapper.querySelector("[data-local-holder-valid-icon]");
    expect(icon).not.toBeNull();
    expect(icon?.attributes.get("class")).toBe("ds-base-input__check-icon");
    expect(icon?.attributes.has("data-local-holder-valid-icon")).toBe(true);
    expect(
      wrapper.querySelector(".ds-base-input__content-after")
    ).not.toBeNull();

    field.value = "";
    syncVisitorHolderInputValid(field, true);
    expect(wrapper.classList.contains("ds-base-input__wrapper--valid")).toBe(
      false
    );
    expect(wrapper.querySelector("[data-local-holder-valid-icon]")).toBeNull();
    expect(wrapper.querySelector("[data-local-holder-valid-slot]")).toBeNull();
  });
});
