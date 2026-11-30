export const FEEDBACK_LAYOUT_GAP = 16;

export type FeedbackColumnCount = 1 | 2 | 3;

export type FeedbackCardPlacement = {
  index: number;
  column: number;
  left: number;
  top: number;
  width: number;
  height: number;
};

export type FeedbackLayoutPlan = {
  columns: number[][];
  placements: FeedbackCardPlacement[];
  cardWidth: number;
  listHeight: number;
};

/** The LandingFeedbackNew source breakpoints: mobile, tablet, desktop. */
export function sourceCols(viewportWidth: number): FeedbackColumnCount {
  return viewportWidth <= 640 ? 1 : viewportWidth <= 1280 ? 2 : 3;
}

function columnHeight(
  column: readonly number[],
  heights: readonly number[],
  gap: number
): number {
  return column.length
    ? column.reduce((total, index) => total + (heights[index] ?? 0), 0) +
        gap * (column.length - 1)
    : 0;
}

function heightSpread(values: readonly number[]): number {
  return values.length ? Math.max(...values) - Math.min(...values) : 0;
}

/**
 * Reproduces the source's initial round-robin columns and its bounded
 * last-card move pass. It intentionally does not choose the shortest column.
 */
export function balanceFeedbackColumns(
  heights: readonly number[],
  columnCount: number,
  gap = FEEDBACK_LAYOUT_GAP
): number[][] {
  const count = Math.max(1, Math.floor(columnCount));
  const columns = Array.from({ length: count }, () => [] as number[]);

  heights.forEach((_, index) => {
    columns[index % count].push(index);
  });

  const spreadFor = (candidate: readonly number[][]): number[] =>
    candidate.map(column => columnHeight(column, heights, gap));

  const spread = (candidate: readonly number[][]): number =>
    heightSpread(spreadFor(candidate));

  let passes = 0;
  while (passes < 100) {
    passes += 1;
    let moved = false;
    const currentSpread = spread(columns);

    for (let sourceIndex = 0; sourceIndex < count; sourceIndex += 1) {
      const source = columns[sourceIndex];
      if (!source?.length) continue;
      const sourceLast = source[source.length - 1];
      if (sourceLast === undefined) continue;

      for (
        let destinationIndex = 0;
        destinationIndex < count;
        destinationIndex += 1
      ) {
        if (destinationIndex === sourceIndex) continue;
        const destination = columns[destinationIndex];
        if (!destination) continue;

        const candidate = columns.map((column, index) =>
          index === sourceIndex
            ? column.slice(0, -1)
            : index === destinationIndex
              ? [...column, sourceLast]
              : [...column]
        );

        if (spread(candidate) + 0.1 < currentSpread) {
          source.pop();
          destination.push(sourceLast);
          moved = true;
          break;
        }
      }
      if (moved) break;
    }

    if (!moved) break;
  }

  return columns;
}

/**
 * Computes the source geometry from measured card heights. The caller supplies
 * heights in the source card order, not in shortest-column order.
 */
export function layoutFeedbackCards(
  listWidth: number,
  heights: readonly number[],
  columnCount: number,
  gap = FEEDBACK_LAYOUT_GAP
): FeedbackLayoutPlan {
  const count = Math.max(1, Math.floor(columnCount));
  const cardWidth = (listWidth - gap * (count - 1)) / count;
  const columns = balanceFeedbackColumns(heights, count, gap);
  const placements: FeedbackCardPlacement[] = [];
  let listHeight = 0;

  columns.forEach((column, columnIndex) => {
    const left = columnIndex * (cardWidth + gap);
    let top = 0;
    column.forEach((index, rowIndex) => {
      if (rowIndex > 0) top += gap;
      const height = heights[index] ?? 0;
      placements.push({
        index,
        column: columnIndex,
        left,
        top,
        width: cardWidth,
        height,
      });
      top += height;
    });
    listHeight = Math.max(listHeight, top);
  });

  return {
    columns,
    placements,
    cardWidth,
    listHeight: Math.max(0, listHeight),
  };
}

type WindowLike = Window & {
  ResizeObserver?: typeof ResizeObserver;
  MutationObserver?: typeof MutationObserver;
};

type ImageLike = HTMLImageElement;

type StyleSnapshot = string | null;

const FEEDBACK_SCOPE = ".feedback[data-v-cc15341a]";
const FEEDBACK_LIST = `${FEEDBACK_SCOPE} .feedback__list`;
const FEEDBACK_CARD_SELECTOR = ".feedback__item";
const installedRoots = new WeakMap<HTMLElement, () => void>();

function findFeedbackList(root: HTMLElement): HTMLElement | null {
  if (
    root.matches(FEEDBACK_CARD_SELECTOR.replace("__item", "__list")) &&
    root.closest(FEEDBACK_SCOPE)
  ) {
    return root;
  }
  return root.querySelector<HTMLElement>(FEEDBACK_LIST);
}

function readSortValue(card: HTMLElement, attribute: string): number | null {
  const raw = card.getAttribute(attribute);
  if (raw === null || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function orderedCards(
  cards: readonly HTMLElement[],
  viewportWidth: number
): HTMLElement[] {
  const attribute =
    viewportWidth <= 640
      ? "data-feedback-sort-mobile"
      : viewportWidth <= 1280
        ? "data-feedback-sort-tablet"
        : "data-feedback-source-order";
  const keyed = cards.map((card, index) => ({
    card,
    index,
    value: readSortValue(card, attribute),
  }));
  if (!keyed.some(item => item.value !== null)) return [...cards];

  return keyed
    .sort(
      (left, right) =>
        (left.value ?? Number.POSITIVE_INFINITY) -
          (right.value ?? Number.POSITIVE_INFINITY) || left.index - right.index
    )
    .map(item => item.card);
}

function computedDisplay(card: HTMLElement, view: WindowLike | null): string {
  const computed = view?.getComputedStyle?.(card);
  return computed?.display ?? card.style.display ?? "";
}

function allCards(list: HTMLElement): HTMLElement[] {
  return Array.from(list.querySelectorAll<HTMLElement>(FEEDBACK_CARD_SELECTOR));
}

function reorderCards(
  list: HTMLElement,
  cards: readonly HTMLElement[],
  ordered: readonly HTMLElement[]
): boolean {
  if (cards.length < 2 || cards.every((card, index) => card === ordered[index]))
    return false;

  // Classic cards are direct children of the scoped list. Do not pull a
  // nested card out of another component if a similarly named item appears in
  // an unrelated nested subtree.
  if (!ordered.every(card => card.parentElement === list)) return false;
  list.append(...ordered);
  return true;
}

function resetCardLayout(card: HTMLElement): void {
  card.style.position = "";
  card.style.top = "";
  card.style.width = "";
  card.style.insetInlineStart = "";
  card.style.insetInlineEnd = "";
  card.style.minHeight = "";
  card.style.height = "";
}

function restoreStyle(element: HTMLElement, snapshot: StyleSnapshot): void {
  if (snapshot === null) element.removeAttribute("style");
  else element.setAttribute("style", snapshot);
}

function imageElements(card: HTMLElement): ImageLike[] {
  return Array.from(card.querySelectorAll<HTMLImageElement>("img"));
}

function imageLoadHandler(image: ImageLike, onLoad: () => void): () => void {
  image.addEventListener("load", onLoad);
  image.addEventListener("error", onLoad);
  return () => {
    image.removeEventListener("load", onLoad);
    image.removeEventListener("error", onLoad);
  };
}

function dimensionSignature(
  list: HTMLElement,
  cards: readonly HTMLElement[],
  viewportWidth: number,
  view: WindowLike | null,
  identity: WeakMap<HTMLElement, number>,
  nextIdentity: { value: number }
): string {
  const parts = [
    String(viewportWidth),
    String(list.clientWidth),
    String(sourceCols(viewportWidth)),
  ];
  for (const card of cards) {
    let id = identity.get(card);
    if (id === undefined) {
      id = nextIdentity.value;
      nextIdentity.value += 1;
      identity.set(card, id);
    }
    const rect = card.getBoundingClientRect();
    parts.push(
      `${id}:${computedDisplay(card, view)}:${rect.width}:${rect.height}:${card.getAttribute("data-feedback-sort-mobile") ?? ""}:${card.getAttribute("data-feedback-sort-tablet") ?? ""}:${card.getAttribute("data-feedback-source-order") ?? ""}`
    );
  }
  return parts.join("|");
}

/**
 * Installs only on the captured Classic LandingFeedbackNew scope. Layout is
 * local DOM geometry only: it does not read records, fields, storage, or use
 * network APIs.
 */
export function installFeedbackLayout(root: HTMLElement): () => void {
  installedRoots.get(root)?.();

  const list = findFeedbackList(root);
  if (!list) return () => {};

  const document = list.ownerDocument;
  const view = (document.defaultView ??
    (typeof window === "undefined" ? null : window)) as WindowLike | null;
  const listStyle = list.getAttribute("style");
  const cardStyles = new Map<HTMLElement, StyleSnapshot>();
  const rememberCards = (cards: readonly HTMLElement[]) => {
    for (const card of cards) {
      if (!cardStyles.has(card))
        cardStyles.set(card, card.getAttribute("style"));
    }
  };

  let disposed = false;
  let animationHandle: number | null = null;
  let delayedHandle: number | null = null;
  let lastSignature: string | null = null;
  const identity = new WeakMap<HTMLElement, number>();
  const nextIdentity = { value: 1 };
  const imageCleanups = new Map<ImageLike, () => void>();
  const observedCards = new Set<HTMLElement>();
  const originalCardOrder = allCards(list);

  const cancelFrame = () => {
    if (animationHandle === null) return;
    if (view?.cancelAnimationFrame) view.cancelAnimationFrame(animationHandle);
    else if (view?.clearTimeout) view.clearTimeout(animationHandle);
    animationHandle = null;
  };
  const cancelDelayed = () => {
    if (delayedHandle === null) return;
    view?.clearTimeout(delayedHandle);
    delayedHandle = null;
  };

  const runLayout = () => {
    if (disposed) return;
    const viewportWidth =
      view?.innerWidth ?? list.ownerDocument.documentElement.clientWidth;
    const cards = allCards(list);
    rememberCards(cards);
    const signature = dimensionSignature(
      list,
      cards,
      viewportWidth,
      view,
      identity,
      nextIdentity
    );
    if (signature === lastSignature) return;
    lastSignature = signature;

    const columns = sourceCols(viewportWidth);
    // The source sorts its data before Vue renders the DOM. CSS nth-child
    // visibility therefore applies to the sorted order, not to the original
    // captured order. Reorder every card first, including cards CSS hides.
    const ordered = orderedCards(cards, viewportWidth);
    if (reorderCards(list, cards, ordered)) lastSignature = null;
    const visible = ordered.filter(
      card => computedDisplay(card, view) !== "none"
    );
    cards.forEach(resetCardLayout);

    if (!visible.length || columns === 1) {
      list.style.height = "";
      return;
    }

    list.style.columnCount = "initial";
    list.style.columnGap = "initial";
    const width = list.clientWidth;
    if (!width) return;
    const cardWidth = (width - FEEDBACK_LAYOUT_GAP * (columns - 1)) / columns;

    visible.forEach(card => {
      card.style.position = "absolute";
      card.style.width = `${cardWidth}px`;
      card.style.insetInlineStart = "0px";
      card.style.top = "0px";
    });
    const heights = visible.map(card => card.getBoundingClientRect().height);
    const plan = layoutFeedbackCards(width, heights, columns);

    for (const placement of plan.placements) {
      const card = visible[placement.index];
      if (!card) continue;
      card.style.insetInlineStart = `${placement.left}px`;
      card.style.top = `${placement.top}px`;
    }
    list.style.height = `${plan.listHeight}px`;
  };

  const schedule = () => {
    if (disposed) return;
    cancelFrame();
    cancelDelayed();

    if (view?.requestAnimationFrame) {
      animationHandle = view.requestAnimationFrame(() => {
        animationHandle = null;
        runLayout();
      });
    } else {
      animationHandle =
        view?.setTimeout(() => {
          animationHandle = null;
          runLayout();
        }, 0) ?? null;
    }
    if (view?.setTimeout) {
      delayedHandle = view.setTimeout(() => {
        delayedHandle = null;
        runLayout();
      }, 300);
    }
  };

  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;
  const ResizeObserverClass = view?.ResizeObserver;
  if (ResizeObserverClass) {
    resizeObserver = new ResizeObserverClass(() => schedule());
  }

  const refreshCards = () => {
    const cards = allCards(list);
    rememberCards(cards);
    for (const card of cards) {
      if (!observedCards.has(card)) {
        observedCards.add(card);
        resizeObserver?.observe(card);
      }
      for (const image of imageElements(card)) {
        if (imageCleanups.has(image)) continue;
        imageCleanups.set(image, imageLoadHandler(image, schedule));
      }
    }
  };

  const onResize = () => schedule();
  view?.addEventListener("resize", onResize);
  refreshCards();
  resizeObserver?.observe(list);

  const MutationObserverClass = view?.MutationObserver;
  if (MutationObserverClass) {
    mutationObserver = new MutationObserverClass(() => {
      refreshCards();
      schedule();
    });
    mutationObserver.observe(list, {
      attributes: true,
      attributeFilter: [
        "class",
        "data-feedback-sort-mobile",
        "data-feedback-sort-tablet",
        "data-feedback-source-order",
      ],
      childList: true,
      subtree: true,
    });
  }

  const fonts = document.fonts;
  if (fonts?.ready) {
    void fonts.ready.then(schedule, () => undefined);
  }

  // Initial synchronous pass keeps the first paint source-shaped; rAF and the
  // 300ms repair mirror the captured component's delayed measurement repairs.
  runLayout();
  schedule();

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    view?.removeEventListener("resize", onResize);
    mutationObserver?.disconnect();
    resizeObserver?.disconnect();
    cancelFrame();
    cancelDelayed();
    for (const removeImageListeners of imageCleanups.values())
      removeImageListeners();
    imageCleanups.clear();
    restoreStyle(list, listStyle);
    for (const [card, snapshot] of cardStyles) restoreStyle(card, snapshot);
    if (
      originalCardOrder.length > 1 &&
      originalCardOrder.every(card => card.parentElement === list)
    )
      list.append(...originalCardOrder);
    if (installedRoots.get(root) === cleanup) installedRoots.delete(root);
  };

  installedRoots.set(root, cleanup);
  return cleanup;
}
