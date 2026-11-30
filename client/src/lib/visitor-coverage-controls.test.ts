import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installVisitorCoverageControls } from "./visitor-coverage-controls";

class FakeStyle {
  private values = new Map<string, string>();
  private priorities = new Map<string, string>();

  getPropertyValue(name: string): string {
    return this.values.get(name) ?? "";
  }

  getPropertyPriority(name: string): string {
    return this.priorities.get(name) ?? "";
  }

  setProperty(name: string, value: string, priority = ""): void {
    if (!value) {
      this.values.delete(name);
      this.priorities.delete(name);
      return;
    }
    this.values.set(name, value);
    this.priorities.set(name, priority);
  }
}

type FakeListener = {
  callback: (event: FakeEvent) => void;
  capture: boolean;
};

type FakeEvent = {
  target: FakeElement;
  key?: string;
  shiftKey?: boolean;
  defaultPrevented: boolean;
  propagationStopped: boolean;
  preventDefault: () => void;
  stopPropagation: () => void;
};

class FakeEventTarget {
  private listeners = new Map<string, FakeListener[]>();

  addEventListener(
    type: string,
    callback: (event: FakeEvent) => void,
    capture = false
  ): void {
    const current = this.listeners.get(type) ?? [];
    current.push({ callback, capture });
    this.listeners.set(type, current);
  }

  removeEventListener(
    type: string,
    callback: (event: FakeEvent) => void,
    capture = false
  ): void {
    const current = this.listeners.get(type) ?? [];
    this.listeners.set(
      type,
      current.filter(
        listener =>
          listener.callback !== callback || listener.capture !== capture
      )
    );
  }

  dispatchEvent(event: FakeEvent): boolean {
    for (const listener of [...(this.listeners.get("click") ?? [])]) {
      listener.callback(event);
    }
    return !event.defaultPrevented;
  }

  dispatch(type: string, event: FakeEvent): boolean {
    for (const listener of [...(this.listeners.get(type) ?? [])]) {
      listener.callback(event);
    }
    return !event.defaultPrevented;
  }

  listenerCount(type: string): number {
    return this.listeners.get(type)?.length ?? 0;
  }

  listenersFor(type: string): Array<(event: FakeEvent) => void> {
    return (this.listeners.get(type) ?? []).map(listener => listener.callback);
  }
}

class FakeElement extends FakeEventTarget {
  readonly ownerDocument: FakeDocument;
  readonly style = new FakeStyle();
  readonly dataset: Record<string, string> = {};
  readonly children: FakeElement[] = [];
  readonly attributes = new Map<string, string>();
  parentElement: FakeElement | null = null;
  isConnected = false;
  className = "";
  id = "";
  type = "";
  dir = "";
  lang = "";
  tabIndex = 0;
  textContent = "";
  focusablesVisible = true;
  private rawHTML = "";

  constructor(
    ownerDocument: FakeDocument,
    readonly tagName: string
  ) {
    super();
    this.ownerDocument = ownerDocument;
  }

  get firstElementChild(): FakeElement | null {
    return this.children[0] ?? null;
  }

  set innerHTML(markup: string) {
    this.rawHTML = markup;
    this.children.length = 0;
    if (markup) this.append(this.ownerDocument.createNativeModal(markup));
  }

  get innerHTML(): string {
    return this.rawHTML;
  }

  append(...nodes: FakeElement[]): void {
    for (const node of nodes) {
      node.parentElement?.removeChild(node);
      node.parentElement = this;
      this.children.push(node);
      node.setConnected(this.isConnected);
    }
  }

  removeChild(node: FakeElement): void {
    const index = this.children.indexOf(node);
    if (index >= 0) {
      this.children.splice(index, 1);
      node.parentElement = null;
      node.setConnected(false);
    }
  }

  remove(): void {
    this.parentElement?.removeChild(this);
  }

  setConnected(value: boolean): void {
    this.isConnected = value;
    this.children.forEach(child => child.setConnected(value));
  }

  focus(): void {
    this.ownerDocument.activeElement = this;
  }

  getClientRects(): Array<object> {
    return this.focusablesVisible ? [{}] : [];
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
    if (name === "id") this.id = value;
    if (name === "class") this.className = value;
  }

  getAttribute(name: string): string | null {
    if (name === "id") return this.id || null;
    if (name === "class") return this.className || null;
    if (name === "disabled" && this.attributes.has(name)) return "";
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
    if (name === "id") this.id = "";
    if (name === "class") this.className = "";
  }

  matches(selector: string): boolean {
    return selector
      .split(",")
      .map(part => part.trim())
      .some(part => this.matchesSingle(part));
  }

  closest<T extends FakeElement = FakeElement>(selector: string): T | null {
    let current: FakeElement | null = this;
    while (current) {
      if (current.matches(selector)) return current as T;
      current = current.parentElement;
    }
    return null;
  }

  querySelector<T extends FakeElement = FakeElement>(
    selector: string
  ): T | null {
    return this.querySelectorAll<T>(selector)[0] ?? null;
  }

  querySelectorAll<T extends FakeElement = FakeElement>(selector: string): T[] {
    const matches: FakeElement[] = [];
    const visit = (node: FakeElement) => {
      node.children.forEach(child => {
        if (child.matches(selector)) matches.push(child);
        visit(child);
      });
    };
    visit(this);
    return matches as T[];
  }

  private matchesSingle(selector: string): boolean {
    if (selector === 'main[data-product-id="visitors"]')
      return (
        this.tagName === "MAIN" &&
        this.getAttribute("data-product-id") === "visitors"
      );
    if (selector === ".visitors-covers-card__button")
      return this.className
        .split(/\s+/)
        .includes("visitors-covers-card__button");
    if (selector === ".ds-modal__root")
      return this.className.split(/\s+/).includes("ds-modal__root");
    if (selector === ".modal-content__title")
      return this.className.split(/\s+/).includes("modal-content__title");
    if (selector === ".ds-modal__backdrop")
      return this.className.split(/\s+/).includes("ds-modal__backdrop");
    if (selector === ".ds-modal__close-btn")
      return this.className.split(/\s+/).includes("ds-modal__close-btn");
    if (selector === ".ds-modal__footer-close")
      return this.className.split(/\s+/).includes("ds-modal__footer-close");
    if (selector === "[data-local-visitor-modal]")
      return Object.prototype.hasOwnProperty.call(
        this.dataset,
        "localVisitorModal"
      );
    if (["script", "iframe", "object", "embed", "form"].includes(selector))
      return this.tagName.toLowerCase() === selector;
    if (selector === "a[href]")
      return this.tagName === "A" && this.getAttribute("href") !== null;
    if (selector === "button:not([disabled])")
      return (
        this.tagName === "BUTTON" && this.getAttribute("disabled") === null
      );
    if (selector === '[tabindex="0"]')
      return this.getAttribute("tabindex") === "0";
    return selector
      .split(".")
      .filter(Boolean)
      .every(className => this.className.split(/\s+/).includes(className));
  }
}

class FakeDocument extends FakeEventTarget {
  readonly body: FakeElement;
  activeElement: FakeElement | null = null;

  constructor() {
    super();
    this.body = new FakeElement(this, "BODY");
    this.body.setConnected(true);
  }

  createElement(tagName: string): FakeElement {
    return new FakeElement(this, tagName.toUpperCase());
  }

  createNativeModal(markup: string): FakeElement {
    const source = this.createElement("div");
    source.className = markup.includes("ds-modal--rtl")
      ? "ds-modal ds-modal--side ds-modal--rtl rtl"
      : "ds-modal ds-modal--side";
    const backdrop = this.createElement("div");
    backdrop.className = "ds-modal__backdrop";
    const inner = this.createElement("div");
    inner.className = "ds-modal__inner";
    const dialog = this.createElement("div");
    dialog.className = "ds-modal__root";
    const title = this.createElement("h3");
    title.className = "modal-content__title";
    title.textContent =
      markup.match(/<h3 class="modal-content__title"[^>]*>(.*?)<\/h3>/)?.[1] ??
      "";
    const footer = this.createElement("div");
    footer.className = "modal-content__footer";
    const link = this.createElement("a");
    link.setAttribute(
      "href",
      markup.match(/<a[^>]+href="([^"]+)"/)?.[1] ?? "/local-policy.pdf"
    );
    const close = this.createElement("button");
    close.className = "ds-modal__close-btn";
    close.type = "button";
    dialog.append(title, footer, close);
    footer.append(link);
    inner.append(dialog);
    source.append(backdrop, inner);
    return source;
  }
}

function installFakeDocument(): FakeDocument {
  const document = new FakeDocument();
  vi.stubGlobal("document", document);
  vi.stubGlobal("Element", FakeElement);
  return document;
}

function createVisitorsRoot(document: FakeDocument): {
  root: FakeElement;
  main: FakeElement;
  buttons: FakeElement[];
} {
  const root = document.createElement("div");
  const main = document.createElement("main");
  main.setAttribute("data-product-id", "visitors");
  const buttons = [0, 1].map(() => {
    const button = document.createElement("button");
    button.className = "visitors-covers-card__button";
    return button;
  });
  main.append(...buttons);
  root.append(main);
  document.body.append(root);
  return { root, main, buttons };
}

function makeEvent(
  target: FakeElement,
  options: Pick<FakeEvent, "key" | "shiftKey"> = {}
): FakeEvent {
  const event: FakeEvent = {
    target,
    ...options,
    defaultPrevented: false,
    propagationStopped: false,
    preventDefault: () => {
      event.defaultPrevented = true;
    },
    stopPropagation: () => {
      event.propagationStopped = true;
    },
  };
  return event;
}

const fixtureFiles = [
  "visitors-native-health-ar.html",
  "visitors-native-health-en.html",
  "visitors-native-belongings-ar.html",
  "visitors-native-belongings-en.html",
];

let cleanup: (() => void) | undefined;

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  vi.unstubAllGlobals();
});

describe("visitor native coverage bridge", () => {
  it("associates each trigger with its dialog and focuses the dialog initially", () => {
    const document = installFakeDocument();
    const { root, buttons } = createVisitorsRoot(document);
    cleanup = installVisitorCoverageControls(
      root as unknown as HTMLElement,
      "en"
    );

    expect(buttons[0].getAttribute("aria-controls")).toBe(
      "visitors-en-health-modal"
    );
    expect(buttons[1].getAttribute("aria-controls")).toBe(
      "visitors-en-belongings-modal"
    );

    buttons[0].dispatchEvent(makeEvent(buttons[0]));
    const dialog = document.body.querySelector(".ds-modal__root");
    expect(dialog?.id).toBe(buttons[0].getAttribute("aria-controls"));
    expect(dialog?.getAttribute("role")).toBe("dialog");
    expect(dialog?.getAttribute("aria-labelledby")).toBe(
      "visitors-en-health-title"
    );
    expect(document.activeElement).toBe(dialog);
  });

  it("removes named modal listeners and ignores stale callbacks when a newer modal opens", () => {
    const document = installFakeDocument();
    const { root, buttons } = createVisitorsRoot(document);
    cleanup = installVisitorCoverageControls(
      root as unknown as HTMLElement,
      "en"
    );

    buttons[0].dispatchEvent(makeEvent(buttons[0]));
    const oldSource = document.body.querySelector(
      "[data-local-visitor-modal]"
    )!;
    const oldClose = oldSource.querySelector(".ds-modal__close-btn")!;
    const oldClick = oldSource.listenersFor("click")[0];
    const oldKeydown = oldSource.listenersFor("keydown")[0];
    expect(oldSource.listenerCount("click")).toBe(1);
    expect(oldSource.listenerCount("keydown")).toBe(1);

    buttons[1].dispatchEvent(makeEvent(buttons[1]));
    const currentSource = document.body.querySelector(
      "[data-local-visitor-modal]"
    )!;
    expect(oldSource.listenerCount("click")).toBe(0);
    expect(oldSource.listenerCount("keydown")).toBe(0);
    expect(currentSource).not.toBe(oldSource);

    oldClick(makeEvent(oldClose));
    oldKeydown(makeEvent(oldSource, { key: "Escape" }));
    expect(currentSource.isConnected).toBe(true);
    expect(document.body.style.getPropertyValue("overflow")).toBe("hidden");
  });

  it("restores the body overflow value and CSS priority exactly once", () => {
    const document = installFakeDocument();
    document.body.style.setProperty("overflow", "scroll", "important");
    const { root, buttons } = createVisitorsRoot(document);
    cleanup = installVisitorCoverageControls(
      root as unknown as HTMLElement,
      "ar"
    );

    buttons[0].dispatchEvent(makeEvent(buttons[0]));
    expect(document.body.style.getPropertyValue("overflow")).toBe("hidden");
    expect(document.body.style.getPropertyPriority("overflow")).toBe("");

    cleanup();
    expect(document.body.style.getPropertyValue("overflow")).toBe("scroll");
    expect(document.body.style.getPropertyPriority("overflow")).toBe(
      "important"
    );
    cleanup();
    expect(document.body.style.getPropertyValue("overflow")).toBe("scroll");
    expect(document.body.style.getPropertyPriority("overflow")).toBe(
      "important"
    );
  });

  it("keeps the Tab trap and no-focusable fallback after initial dialog focus", () => {
    const document = installFakeDocument();
    const { root, buttons } = createVisitorsRoot(document);
    cleanup = installVisitorCoverageControls(
      root as unknown as HTMLElement,
      "en"
    );
    buttons[0].dispatchEvent(makeEvent(buttons[0]));
    const source = document.body.querySelector("[data-local-visitor-modal]")!;
    const dialog = source.querySelector(".ds-modal__root")!;
    const fields = source.querySelectorAll("a[href],button:not([disabled])");
    const last = fields.at(-1)!;

    last.focus();
    const forward = makeEvent(last, { key: "Tab" });
    source.dispatch("keydown", forward);
    expect(forward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(fields[0]);

    dialog.focus();
    const backwards = makeEvent(dialog, { key: "Tab", shiftKey: true });
    source.dispatch("keydown", backwards);
    expect(backwards.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);

    source.focusablesVisible = false;
    const fallback = makeEvent(dialog, { key: "Tab" });
    source.dispatch("keydown", fallback);
    expect(fallback.defaultPrevented).toBe(true);
  });

  it("keeps all four local native fixtures free of active content while retaining source structure and links", () => {
    for (const file of fixtureFiles) {
      const markup = readFileSync(
        new URL(`./source-ui/${file}`, import.meta.url),
        "utf8"
      );
      expect(markup).not.toMatch(/<(script|iframe|object|embed|form)\b/i);
      expect(markup).toContain('class="ds-modal');
      expect(markup).toContain('class="ds-modal__root"');
      expect(markup).toContain('class="modal-content__title"');
      expect(markup).toContain('class="ds-modal__close-btn"');
      expect(markup).toMatch(/href="\/qic-product-assets\/[^"]+\.pdf"/);
    }
  });
});
