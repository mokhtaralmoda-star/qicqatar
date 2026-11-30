import { describe, expect, it } from "vitest";
import {
  balanceFeedbackColumns,
  installFeedbackLayout,
  layoutFeedbackCards,
  sourceCols,
} from "./feedback-layout";

describe("LandingFeedbackNew source geometry", () => {
  it("keeps the exact viewport column breakpoints", () => {
    expect(sourceCols(640)).toBe(1);
    expect(sourceCols(641)).toBe(2);
    expect(sourceCols(1280)).toBe(2);
    expect(sourceCols(1281)).toBe(3);
  });

  it("starts round-robin and performs the source's exact last-card moves", () => {
    expect(balanceFeedbackColumns([100, 40, 80, 20], 2)).toEqual([
      [0],
      [1, 3, 2],
    ]);
  });

  it("does not replace the source move pass with shortest-column assignment", () => {
    // Round-robin starts as [0, 2] / [1], then the source considers only the
    // last item and ends at [0] / [1, 3, 2]. A shortest-column pass gives a
    // different assignment for this sequence.
    expect(balanceFeedbackColumns([100, 40, 80, 20], 2)).not.toEqual([
      [0, 3],
      [1, 2],
    ]);
  });

  it("uses measured card widths, 16px gaps, non-overlapping tops, and max height", () => {
    const plan = layoutFeedbackCards(1000, [100, 40, 80, 20], 2);
    expect(plan.cardWidth).toBe(492);
    expect(plan.columns).toEqual([[0], [1, 3, 2]]);
    expect(plan.listHeight).toBe(172);
    expect(plan.placements).toEqual([
      { index: 0, column: 0, left: 0, top: 0, width: 492, height: 100 },
      { index: 1, column: 1, left: 508, top: 0, width: 492, height: 40 },
      { index: 3, column: 1, left: 508, top: 56, width: 492, height: 20 },
      { index: 2, column: 1, left: 508, top: 92, width: 492, height: 80 },
    ]);

    for (const column of plan.columns) {
      const items = plan.placements.filter(
        item => item.column === plan.columns.indexOf(column)
      );
      for (let index = 1; index < items.length; index += 1) {
        expect(items[index - 1]!.top + items[index - 1]!.height + 16).toBe(
          items[index]!.top
        );
      }
    }
  });

  it("sorts all Classic cards before visibility filtering at every source breakpoint", () => {
    const tablet = [0, 0, 10, 1, 2, 10, 3, 10, 10, 10];
    const mobile = [
      1,
      1,
      undefined,
      0,
      undefined,
      undefined,
      2,
      undefined,
      undefined,
      undefined,
    ];
    const cases = [
      { width: 1534, expected: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
      { width: 1280, expected: [0, 1, 3, 4, 6, 2, 5, 7, 8, 9] },
      { width: 641, expected: [0, 1, 3, 4, 6, 2, 5, 7, 8, 9] },
      { width: 640, expected: [3, 0, 1, 6, 2, 4, 5, 7, 8, 9] },
    ];

    for (const { width, expected } of cases) {
      const fixture = makeLifecycleFixture(width, 10);
      const originalOrder = [...fixture.cards];
      fixture.cards.forEach((card, index) => {
        card.setAttribute("data-feedback-source-order", String(index));
        card.setAttribute("data-feedback-sort-tablet", String(tablet[index]));
        if (mobile[index] !== undefined)
          card.setAttribute("data-feedback-sort-mobile", String(mobile[index]));
      });
      if (width === 1280) fixture.cards[3]!.display = "none";

      const cleanup = installFeedbackLayout(fixture.root);
      expect(
        fixture.cards.map(card =>
          Number(card.getAttribute("data-feedback-source-order"))
        )
      ).toEqual(expected);
      cleanup();
      expect(fixture.cards).toEqual(originalOrder);
    }
  });
});

type FakeStyle = Record<string, string>;

type FakeElement = {
  style: FakeStyle;
  attributes: Map<string, string>;
  display: string;
  rect: { width: number; height: number };
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  addEventListener(type: string): void;
  removeEventListener(type: string): void;
  parentElement: FakeElement | null;
  append(...nodes: FakeElement[]): void;
  getBoundingClientRect(): { width: number; height: number };
  querySelectorAll<T>(selector: string): T[];
};

function makeElement(
  attributes: Record<string, string>,
  rect: { width: number; height: number },
  display = "block"
): FakeElement {
  const stored = new Map(Object.entries(attributes));
  const listeners = new Map<string, Set<unknown>>();
  const style: FakeStyle = {
    position: "",
    top: "",
    width: "",
    insetInlineStart: "",
    insetInlineEnd: "",
    minHeight: "",
    height: "",
    columnCount: "",
    columnGap: "",
  };
  return {
    style,
    attributes: stored,
    display,
    rect,
    getAttribute(name) {
      return stored.get(name) ?? null;
    },
    setAttribute(name, value) {
      stored.set(name, value);
    },
    removeAttribute(name) {
      stored.delete(name);
    },
    addEventListener(type) {
      const current = listeners.get(type) ?? new Set();
      current.add(type);
      listeners.set(type, current);
    },
    removeEventListener(type) {
      listeners.get(type)?.clear();
    },
    parentElement: null,
    append() {},
    getBoundingClientRect() {
      return rect;
    },
    querySelectorAll<T>(selector: string) {
      return selector === "img" ? ([] as T[]) : ([] as T[]);
    },
  };
}

function makeLifecycleFixture(width: number, cardCount = 2) {
  const cards = Array.from({ length: cardCount }, (_, index) =>
    makeElement(
      index === 0
        ? { style: "position:sticky;height:22px" }
        : index === 1
          ? { style: "width:33px" }
          : {},
      { width: 280, height: index === 0 ? 60 : index === 1 ? 40 : 40 + index }
    )
  );
  const list = makeElement(
    { style: "height:99px" },
    { width, height: 99 }
  ) as FakeElement & {
    clientWidth: number;
    ownerDocument: any;
    matches(selector: string): boolean;
    closest(selector: string): FakeElement | null;
  };
  list.clientWidth = width;
  cards.forEach(card => (card.parentElement = list));
  list.append = (...nodes: FakeElement[]) => {
    nodes.forEach(node => {
      const currentIndex = cards.indexOf(node);
      if (currentIndex >= 0) cards.splice(currentIndex, 1);
      cards.push(node);
      node.parentElement = list;
    });
  };
  list.matches = () => false;
  list.closest = () => null;
  list.querySelectorAll = <T>(selector: string): T[] =>
    selector === ".feedback__item" ? (cards as unknown as T[]) : ([] as T[]);

  let nextFrame = 1;
  let nextTimer = 1;
  const frames = new Set<number>();
  const timers = new Set<number>();
  const removedEvents: string[] = [];
  let resizeDisconnected = false;
  let mutationDisconnected = false;

  class FakeResizeObserver {
    constructor(_callback: () => void) {}
    observe(): void {}
    disconnect(): void {
      resizeDisconnected = true;
    }
  }
  class FakeMutationObserver {
    constructor(_callback: () => void) {}
    observe(): void {}
    disconnect(): void {
      mutationDisconnected = true;
    }
  }

  const view = {
    innerWidth: width,
    getComputedStyle: (element: FakeElement) => ({ display: element.display }),
    addEventListener: () => undefined,
    removeEventListener: (type: string) => removedEvents.push(type),
    requestAnimationFrame: (callback: () => void) => {
      const id = nextFrame++;
      frames.add(id);
      void callback;
      return id;
    },
    cancelAnimationFrame: (id: number) => frames.delete(id),
    setTimeout: (callback: () => void, _delay: number) => {
      const id = nextTimer++;
      timers.add(id);
      void callback;
      return id;
    },
    clearTimeout: (id: number) => timers.delete(id),
    ResizeObserver: FakeResizeObserver,
    MutationObserver: FakeMutationObserver,
  };
  const document = {
    defaultView: view,
    documentElement: { clientWidth: width },
    fonts: { ready: Promise.resolve() },
  };
  list.ownerDocument = document;

  const root = {
    matches: () => false,
    querySelector: (selector: string) =>
      selector === ".feedback[data-v-cc15341a] .feedback__list" ? list : null,
  } as unknown as HTMLElement;

  return {
    root,
    list,
    cards,
    view,
    frames,
    timers,
    get resizeDisconnected() {
      return resizeDisconnected;
    },
    get mutationDisconnected() {
      return mutationDisconnected;
    },
    removedEvents,
  };
}

describe("feedback layout lifecycle", () => {
  it("clears mobile list/card layout while retaining source CSS and restores it on cleanup", () => {
    const fixture = makeLifecycleFixture(640);
    const cleanup = installFeedbackLayout(fixture.root);

    expect(fixture.list.style.height).toBe("");
    expect(fixture.cards[0]!.style.position).toBe("");
    expect(fixture.cards[0]!.getAttribute("style")).toBe(
      "position:sticky;height:22px"
    );

    cleanup();
    expect(fixture.list.getAttribute("style")).toBe("height:99px");
    expect(fixture.cards[0]!.getAttribute("style")).toBe(
      "position:sticky;height:22px"
    );
    expect(fixture.cards[1]!.getAttribute("style")).toBe("width:33px");
    expect(fixture.resizeDisconnected).toBe(true);
    expect(fixture.mutationDisconnected).toBe(true);
    expect(fixture.frames.size).toBe(0);
    expect(fixture.timers.size).toBe(0);
    expect(fixture.removedEvents).toEqual(["resize"]);
  });
});
