import { describe, expect, it } from "vitest";
import { formatVisitorHolderPhoneEdit } from "./visitor-holder-phone";
import { installVisitorPhoneFocus } from "./visitor-phone-focus";

type FakeClick = { target: FakeElement };
type Listener = (event: FakeClick) => void;

class FakeElement {
  readonly children: FakeElement[] = [];
  readonly listeners = new Map<string, Set<Listener>>();
  parent: FakeElement | null = null;

  constructor(readonly className = "") {}

  append(child: FakeElement): FakeElement {
    child.parent = this;
    this.children.push(child);
    return child;
  }

  contains(candidate: FakeElement): boolean {
    for (
      let current: FakeElement | null = candidate;
      current;
      current = current.parent
    )
      if (current === this) return true;
    return false;
  }

  querySelector<T extends FakeElement = FakeElement>(
    selector: string
  ): T | null {
    const match = this.children.find(child =>
      selector === ".ds-country-select"
        ? child.className.split(/\s+/).includes("ds-country-select")
        : false
    );
    if (match) return match as T;
    for (const child of this.children) {
      const nested = child.querySelector<T>(selector);
      if (nested) return nested;
    }
    return null;
  }

  addEventListener(type: string, listener: Listener): void {
    const listeners = this.listeners.get(type) ?? new Set<Listener>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: Listener): void {
    this.listeners.get(type)?.delete(listener);
  }

  emit(type: string, target: FakeElement = this): void {
    this.listeners.get(type)?.forEach(listener => listener({ target }));
  }

  click(target: FakeElement): void {
    this.emit("click", target);
  }
}

class FakeInput extends FakeElement {
  focusCount = 0;
  lastFocusOptions: FocusOptions | undefined;
  value = "+974 ";
  selectionStart: number | null = 0;
  selectionEnd: number | null = 0;
  selectionDirection: "forward" | "backward" | "none" = "none";
  disabled = false;
  readOnly = false;

  focus(options?: FocusOptions): void {
    this.focusCount += 1;
    this.lastFocusOptions = options;
    this.emit("focus");
  }

  setSelectionRange(
    start: number,
    end: number,
    direction: "forward" | "backward" | "none" = "none"
  ): void {
    this.selectionStart = start;
    this.selectionEnd = end;
    this.selectionDirection = direction;
  }
}

function fixture() {
  const wrapper = new FakeElement("ds-base-input__wrapper");
  const input = new FakeInput("ds-base-input__field");
  const placeholder = new FakeElement("ds-base-input__input-placeholder");
  const placeholderDigit = new FakeElement(
    "ds-base-input__input-placeholder-letter"
  );
  const countrySelector = new FakeElement("ds-country-select");
  const countryFlag = new FakeElement("ds-country-flag");
  wrapper.append(input);
  wrapper.append(placeholder);
  wrapper.append(countrySelector);
  placeholder.append(placeholderDigit);
  countrySelector.append(countryFlag);
  return {
    wrapper,
    input,
    placeholder,
    placeholderDigit,
    countrySelector,
    countryFlag,
  };
}

function install(
  input: FakeInput,
  wrapper: FakeElement,
  getEditableStart = () => 5
): () => void {
  return installVisitorPhoneFocus(
    input as unknown as HTMLInputElement,
    wrapper as unknown as HTMLElement,
    getEditableStart
  );
}

function insert(input: FakeInput, text: string, iso = "QA"): void {
  input.emit("beforeinput");
  const start = input.selectionStart ?? 0;
  const end = input.selectionEnd ?? start;
  const raw = input.value.slice(0, start) + text + input.value.slice(end);
  const edit = formatVisitorHolderPhoneEdit(raw, iso, start + text.length);
  input.value = edit.value;
  input.setSelectionRange(edit.start, edit.end);
}

describe("visitor phone wrapper focus", () => {
  it("focuses the real input after the prefix from the placeholder and wrapper", () => {
    const { wrapper, input, placeholderDigit } = fixture();
    const cleanup = install(input, wrapper);

    wrapper.click(placeholderDigit);
    wrapper.click(wrapper);

    expect(input.focusCount).toBe(2);
    expect(input.lastFocusOptions).toEqual({ preventScroll: true });
    expect([input.selectionStart, input.selectionEnd]).toEqual([5, 5]);
    cleanup();
  });

  it("clamps direct clicks before the prefix without refocusing the input", () => {
    const { wrapper, input } = fixture();
    const cleanup = install(input, wrapper);
    // Native caret placement can occur after focus and before click.
    input.focus();
    input.setSelectionRange(0, 0);
    wrapper.click(input);

    expect(input.focusCount).toBe(1);
    expect([input.selectionStart, input.selectionEnd]).toEqual([5, 5]);
    insert(input, "5");
    expect(input.value).toBe("+974 5");
    cleanup();
  });

  it("preserves native middle-caret clicks and selected middle slots", () => {
    const { wrapper, input } = fixture();
    const cleanup = install(input, wrapper);
    input.value = "+974 5123 4567";
    input.setSelectionRange(7, 7);
    wrapper.click(input);
    input.emit("select");
    expect([input.selectionStart, input.selectionEnd]).toEqual([7, 7]);
    input.setSelectionRange(7, 9, "backward");
    wrapper.click(input);
    input.emit("select");
    input.emit("beforeinput");
    expect([input.selectionStart, input.selectionEnd]).toEqual([7, 9]);
    expect(input.selectionDirection).toBe("backward");
    insert(input, "9");
    expect(input.value).toBe("+974 5194 567");
    cleanup();
  });

  it("keeps Select All for replacing with national or fully prefixed digits", () => {
    for (const replacement of ["31234567", "+974 3123 4567"]) {
      const { wrapper, input } = fixture();
      const cleanup = install(input, wrapper);
      input.value = "+974 5123 4567";
      input.setSelectionRange(0, input.value.length);
      input.emit("select");
      wrapper.click(input);
      input.emit("beforeinput");
      expect([input.selectionStart, input.selectionEnd]).toEqual([0, 14]);
      insert(input, replacement);
      expect(input.value).toBe("+974 3123 4567");
      cleanup();
    }
  });

  it("guards keyboard or other insertions before the prefix before formatting", () => {
    const { wrapper, input } = fixture();
    const cleanup = install(input, wrapper);
    input.setSelectionRange(0, 0);
    // beforeinput is the final guard even without an earlier select/click event.
    insert(input, "51234567");
    expect(input.value).toBe("+974 5123 4567");
    input.setSelectionRange(2, 2);
    input.emit("select");
    expect([input.selectionStart, input.selectionEnd]).toEqual([5, 5]);
    cleanup();
  });

  it("protects the literal prefix when replacing only part of the value", () => {
    const { wrapper, input } = fixture();
    const cleanup = install(input, wrapper);
    input.value = "+974 5123 4567";
    input.setSelectionRange(0, 7);
    insert(input, "9");
    expect(input.value).toBe("+974 9234 567");
    input.setSelectionRange(0, input.value.length);
    insert(input, "");
    expect(input.value).toBe("+974 ");
    cleanup();
  });

  it("uses the current country's prefix rather than a fixed Qatar offset", () => {
    const { wrapper, input } = fixture();
    let prefix = 5;
    const cleanup = install(input, wrapper, () => prefix);
    prefix = 4;
    input.value = "+44 ";
    input.setSelectionRange(0, 0);
    wrapper.click(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([4, 4]);
    insert(input, "1234567890", "GB");
    expect(input.value).toBe("+44 1234 567890");
    prefix = 0;
    input.value = "";
    input.setSelectionRange(0, 0);
    input.emit("focus");
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);
    cleanup();
  });

  it("leaves the country selector and its children to the country picker", () => {
    const { wrapper, input, countrySelector, countryFlag } = fixture();
    const cleanup = install(input, wrapper);

    wrapper.click(countrySelector);
    wrapper.click(countryFlag);

    expect(input.focusCount).toBe(0);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);
    cleanup();
  });

  it("does not focus or change disabled or read-only shared contacts", () => {
    for (const property of ["disabled", "readOnly"] as const) {
      const { wrapper, input, placeholderDigit } = fixture();
      const cleanup = install(input, wrapper);
      input[property] = true;
      wrapper.click(placeholderDigit);
      wrapper.click(input);
      input.emit("select");
      input.emit("beforeinput");
      expect(input.focusCount).toBe(0);
      expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);
      expect(input[property]).toBe(true);
      cleanup();
    }
  });

  it("cleans up all input and wrapper listeners without duplicate installation", () => {
    const { wrapper, input, placeholder } = fixture();
    const firstCleanup = install(input, wrapper);
    const secondCleanup = install(input, wrapper);

    wrapper.click(placeholder);
    expect(input.focusCount).toBe(1);
    firstCleanup();
    wrapper.click(placeholder);
    expect(input.focusCount).toBe(2);
    secondCleanup();
    wrapper.click(placeholder);
    input.setSelectionRange(0, 0);
    input.emit("focus");
    input.emit("select");
    input.emit("beforeinput");
    expect(input.focusCount).toBe(2);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);
    expect([...input.listeners.values()].every(set => set.size === 0)).toBe(
      true
    );
  });
});
