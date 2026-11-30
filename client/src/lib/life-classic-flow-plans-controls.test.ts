import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EmblaCarousel from "embla-carousel";
import {
  installLifeClassicFlowPlansControls,
  isLifeClassicFlowPlansRoute,
} from "./life-classic-flow-plans-controls";

vi.mock("embla-carousel", () => ({ default: vi.fn() }));

class TestElement {
  attributes = new Map<string, string>();
  listeners = new Map<string, Set<(event: any) => void>>();
  parent: TestElement | null = null;
  children: TestElement[] = [];
  ownerDocument: { activeElement: TestElement | null };
  constructor(
    attributes: Record<string, string> = {},
    document = { activeElement: null as TestElement | null }
  ) {
    this.ownerDocument = document;
    Object.entries(attributes).forEach(([name, value]) =>
      this.attributes.set(name, value)
    );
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
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  matches(selector: string) {
    if (selector.startsWith("main["))
      return this.getAttribute("data-product-id") === "life-classic-flow-plans";
    if (selector.startsWith("."))
      return (this.getAttribute("class") ?? "")
        .split(/\s+/)
        .includes(selector.slice(1));
    const attribute = selector.match(/^\[([^\]=]+)(?:="([^"]*)")?\]$/);
    return (
      !!attribute &&
      this.hasAttribute(attribute[1]) &&
      (attribute[2] === undefined ||
        this.getAttribute(attribute[1]) === attribute[2])
    );
  }
  append(child: TestElement) {
    child.parent = this;
    child.ownerDocument = this.ownerDocument;
    this.children.push(child);
    return child;
  }
  contains(element: TestElement) {
    for (
      let current: TestElement | null = element;
      current;
      current = current.parent
    )
      if (current === this) return true;
    return false;
  }
  closest(selector: string): TestElement | null {
    for (
      let current: TestElement | null = this;
      current;
      current = current.parent
    )
      if (current.matches(selector)) return current;
    return null;
  }
  querySelectorAll(selector: string): TestElement[] {
    const all = this.children.flatMap(child => [
      child,
      ...child.querySelectorAll("*"),
    ]);
    if (selector === "*") return all;
    if (selector.startsWith("button,"))
      return all.filter(
        element =>
          element.hasAttribute("data-local-coverage-close") ||
          element.hasAttribute("data-dialog-link")
      );
    return all.filter(element => element.matches(selector));
  }
  querySelector(selector: string) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  addEventListener(name: string, listener: (event: any) => void) {
    const listeners = this.listeners.get(name) ?? new Set();
    listeners.add(listener);
    this.listeners.set(name, listeners);
  }
  removeEventListener(name: string, listener: (event: any) => void) {
    this.listeners.get(name)?.delete(listener);
  }
  focus() {
    this.ownerDocument.activeElement = this;
  }
}

function event(target: TestElement, properties: Record<string, unknown> = {}) {
  return {
    target,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    stopImmediatePropagation: vi.fn(),
    ...properties,
  };
}
function dispatch(
  root: TestElement,
  kind: string,
  target: TestElement,
  properties: Record<string, unknown> = {}
) {
  const value = event(target, properties);
  root.listeners.get(kind)?.forEach(listener => listener(value));
  return value;
}
function fixture(locale: "ar" | "en" = "ar") {
  const root = new TestElement({
    "data-product-id": "life-classic-flow-plans",
  });
  const plus = root.append(
    new TestElement({
      "data-local-plan-choice": "plus",
      "aria-pressed": "false",
    })
  );
  const classic = root.append(
    new TestElement({
      "data-local-plan-choice": "classic",
      "aria-pressed": "false",
    })
  );
  const back = root.append(new TestElement({ "data-local-classic-back": "" }));
  const slides = Array.from({ length: 3 }, (_, index) =>
    root.append(
      new TestElement({
        "data-local-review-slide": String(index),
        ...(index ? { hidden: "" } : {}),
      })
    )
  );
  const dots = slides.map((_, index) =>
    root.append(new TestElement({ "data-local-review-index": String(index) }))
  );
  const open = root.append(new TestElement({ "data-local-coverage-open": "" }));
  const dialog = root.append(
    new TestElement({
      "data-local-coverage-dialog": "",
      hidden: "",
      "aria-hidden": "true",
    })
  );
  const close = dialog.append(
    new TestElement({ "data-local-coverage-close": "" })
  );
  const link = dialog.append(new TestElement({ "data-dialog-link": "" }));
  const context = {
    locale,
    route: `/${locale}/life-classic/flow/plans`,
    navigate: vi.fn(),
    onNotice: vi.fn(),
  };
  const cleanup = installLifeClassicFlowPlansControls(
    root as unknown as HTMLElement,
    context
  );
  return {
    root,
    plus,
    classic,
    back,
    slides,
    dots,
    open,
    dialog,
    close,
    link,
    context,
    cleanup,
  };
}

beforeEach(() => vi.stubGlobal("Element", TestElement));
afterEach(() => vi.unstubAllGlobals());

describe("Classic reference flow plans controls", () => {
  it.each([
    "life-classic/flow/plans",
    "/ar/life-classic/flow/plans",
    "/en/life-classic/flow/plans?reference=1",
  ])("recognizes only the registered plans route %s", route =>
    expect(isLifeClassicFlowPlansRoute(route)).toBe(true)
  );
  it.each([
    "life-classic",
    "life-classic/coverage",
    "life-classic/flow/insured-info",
  ])("does not take ownership of %s", route =>
    expect(isLifeClassicFlowPlansRoute(route)).toBe(false)
  );
  it("opens local limits after either choice, without creating a quote", () => {
    const f = fixture();
    const clicked = dispatch(f.root, "click", f.plus);
    expect(clicked.preventDefault).toHaveBeenCalled();
    expect(f.plus.getAttribute("aria-pressed")).toBe("true");
    expect(f.classic.getAttribute("aria-pressed")).toBe("false");
    expect(f.context.navigate).toHaveBeenCalledWith(
      "/ar/life-classic/flow/limits"
    );
    expect(f.context.onNotice).not.toHaveBeenCalled();
    dispatch(f.root, "click", f.classic);
    expect(f.classic.getAttribute("aria-pressed")).toBe("true");
    expect(f.plus.getAttribute("aria-pressed")).toBe("false");
    expect(f.context.navigate).toHaveBeenCalledTimes(2);
    expect(f.context.navigate).toHaveBeenLastCalledWith(
      "/ar/life-classic/flow/limits"
    );
    f.cleanup();
  });
  it.each(["ar", "en"] as const)(
    "restores the selected plan when plans remount in %s",
    locale => {
      const first = fixture();
      dispatch(first.root, "click", first.classic);
      first.cleanup();
      const remounted = fixture(locale);
      expect(remounted.classic.getAttribute("aria-pressed")).toBe("true");
      expect(remounted.plus.getAttribute("aria-pressed")).toBe("false");
      remounted.cleanup();
      expect(remounted.classic.getAttribute("aria-pressed")).toBe("false");
      expect(remounted.plus.getAttribute("aria-pressed")).toBe("false");
    }
  );
  it.each(["ar", "en"] as const)(
    "returns locally to the %s landing",
    locale => {
      const f = fixture(locale);
      dispatch(f.root, "click", f.back);
      expect(f.context.navigate).toHaveBeenCalledTimes(1);
      expect(f.context.navigate).toHaveBeenCalledWith(
        `/${locale}/life-classic`
      );
      f.cleanup();
    }
  );
  it("switches only valid review indices and reverses keyboard direction in RTL", () => {
    const f = fixture();
    expect(f.slides[0].hasAttribute("hidden")).toBe(false);
    expect(f.slides[1].hasAttribute("hidden")).toBe(true);
    dispatch(f.root, "click", f.dots[2]);
    expect(f.slides[2].hasAttribute("hidden")).toBe(false);
    expect(f.dots[2].getAttribute("data-active")).toBe("true");
    dispatch(f.root, "keydown", f.dots[2], { key: "ArrowLeft" });
    expect(f.slides[2].hasAttribute("hidden")).toBe(false);
    expect(f.root.ownerDocument.activeElement).toBe(f.dots[2]);
    dispatch(f.root, "keydown", f.dots[2], { key: "ArrowRight" });
    expect(f.slides[1].hasAttribute("hidden")).toBe(false);
    dispatch(
      f.root,
      "click",
      f.root.append(new TestElement({ "data-local-review-index": "999" }))
    );
    expect(f.slides[1].hasAttribute("hidden")).toBe(false);
    f.cleanup();
  });
  it("reports a failed modal render without inventing a route or PDF", () => {
    const f = fixture();
    f.cleanup();
    f.root.children = f.root.children.filter(child => child !== f.dialog);
    const cleanup = installLifeClassicFlowPlansControls(
      f.root as unknown as HTMLElement,
      f.context
    );
    const clicked = dispatch(f.root, "click", f.open);
    expect(clicked.preventDefault).toHaveBeenCalled();
    expect(f.context.navigate).not.toHaveBeenCalled();
    expect(f.context.onNotice).toHaveBeenCalledWith(
      expect.stringContaining("تعذّر عرض")
    );
    cleanup();
  });
  it("opens and closes coverage locally, traps Tab and returns focus", () => {
    const f = fixture();
    dispatch(f.root, "click", f.open);
    expect(f.dialog.hasAttribute("hidden")).toBe(false);
    expect(f.root.ownerDocument.activeElement).toBe(f.close);
    f.link.focus();
    dispatch(f.root, "keydown", f.link, { key: "Tab", shiftKey: false });
    expect(f.root.ownerDocument.activeElement).toBe(f.close);
    dispatch(f.root, "keydown", f.close, { key: "Escape" });
    expect(f.dialog.hasAttribute("hidden")).toBe(true);
    expect(f.root.ownerDocument.activeElement).toBe(f.open);
    f.cleanup();
  });
  it("cleans up and reinstallation does not duplicate listeners or preserve selection", () => {
    const f = fixture();
    dispatch(f.root, "click", f.plus);
    dispatch(f.root, "click", f.dots[1]);
    f.cleanup();
    f.cleanup();
    expect(f.plus.getAttribute("aria-pressed")).toBe("false");
    expect(f.dots[1].getAttribute("data-active")).toBeNull();
    expect(f.root.listeners.get("click")?.size).toBe(0);
    expect(f.root.listeners.get("keydown")?.size).toBe(0);
    const cleanup = installLifeClassicFlowPlansControls(
      f.root as unknown as HTMLElement,
      f.context
    );
    const cleanupAgain = installLifeClassicFlowPlansControls(
      f.root as unknown as HTMLElement,
      f.context
    );
    expect(f.root.listeners.get("click")?.size).toBe(1);
    cleanupAgain();
    cleanup();
    expect(f.root.listeners.get("click")?.size).toBe(0);
  });
  it("uses the source Embla options, keeps every slide measurable, syncs drag selection and destroys the engine", () => {
    const f = fixture("en");
    f.cleanup();
    const viewport = f.root.append(
      new TestElement({ class: "ds-carousel__viewport" })
    );
    const callbacks = new Map<string, () => void>();
    let selected = 0;
    const api = {
      on: vi.fn((event: string, callback: () => void) => {
        callbacks.set(event, callback);
        return api;
      }),
      off: vi.fn(),
      destroy: vi.fn(),
      selectedScrollSnap: () => selected,
      scrollTo: vi.fn((index: number) => {
        selected = index;
        callbacks.get("select")?.();
      }),
    };
    vi.mocked(EmblaCarousel).mockReturnValue(
      api as unknown as ReturnType<typeof EmblaCarousel>
    );
    const cleanup = installLifeClassicFlowPlansControls(
      f.root as unknown as HTMLElement,
      f.context
    );
    expect(EmblaCarousel).toHaveBeenCalledWith(viewport, {
      duration: 20,
      direction: "ltr",
      slidesToScroll: 1,
      loop: false,
    });
    expect(f.slides.every(slide => !slide.hasAttribute("hidden"))).toBe(true);
    selected = 2;
    callbacks.get("select")?.();
    expect(f.dots[2].getAttribute("data-active")).toBe("true");
    expect(f.dots[2].getAttribute("class")).toContain(
      "ds-pagination-dots__dot--active"
    );
    dispatch(f.root, "click", f.dots[1]);
    expect(api.scrollTo).toHaveBeenCalledWith(1);
    expect(f.slides[1].getAttribute("aria-hidden")).toBe("false");
    expect(f.context.navigate).not.toHaveBeenCalled();
    cleanup();
    expect(api.off).toHaveBeenCalledTimes(2);
    expect(api.destroy).toHaveBeenCalledTimes(1);
    expect(f.slides[1].hasAttribute("hidden")).toBe(true);
  });
});
