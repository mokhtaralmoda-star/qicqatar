import {
  installLifeClassicFlowPlansControls,
  type LifeClassicFlowPlansContext,
} from "./life-classic-flow-plans-controls";
import { lifeClassicLimitInfoMarkup } from "./life-classic-limit-info-markup";
import { lifeClassicLimitOptions } from "./life-classic-limit-cover-reference";
import {
  chooseLifeClassicReferenceLimit,
  isLifeClassicFlowLimitsRoute,
  lifeClassicReferenceSelection,
  lifeClassicPersonalDetailsPreviewPath,
  type LifeClassicReferenceLimit,
} from "./life-classic-reference-flow";

const installed = new WeakMap<HTMLElement, () => void>();
const validLimit = (
  value: string | undefined
): value is LifeClassicReferenceLimit =>
  value !== undefined && ["basic", "plus", "ideal", "full"].includes(value);

/** Public native RadioQC state; no lead, quote, personal fields or service calls. */
export function installLifeClassicFlowLimitsControls(
  root: HTMLElement,
  context: LifeClassicFlowPlansContext
): () => void {
  installed.get(root)?.();
  if (!isLifeClassicFlowLimitsRoute(context.route)) return () => {};
  const selector = 'main[data-product-id="life-classic-flow-limits"]';
  const scope = root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
  if (!scope) return () => {};
  const rows = [
    ...scope.querySelectorAll<HTMLElement>("[data-local-limit-row]"),
  ];
  const inputs = [
    ...scope.querySelectorAll<HTMLInputElement>(
      'input[type="radio"][data-local-limit-choice]'
    ),
  ];
  const restores: (() => void)[] = [];
  const seen = new WeakMap<Element, Set<string>>();
  const attribute = (
    element: HTMLElement,
    name: string,
    value: string | null
  ) => {
    const names = seen.get(element) ?? new Set<string>();
    seen.set(element, names);
    if (!names.has(name)) {
      names.add(name);
      const old = element.getAttribute(name);
      restores.push(() =>
        old === null
          ? element.removeAttribute(name)
          : element.setAttribute(name, old)
      );
    }
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  };
  inputs.forEach(input => {
    const checked = input.checked;
    const disabled = input.disabled;
    restores.push(() => {
      input.checked = checked;
      input.disabled = disabled;
    });
    // OriginalFlowPage disables unowned inputs first; these are public UI radios only.
    input.disabled = false;
  });
  const formatNumber = (value: number) =>
    new Intl.NumberFormat("en-US").format(value);
  const setText = (element: HTMLElement, value: string) => {
    const old = element.textContent;
    restores.push(() => {
      element.textContent = old;
    });
    element.textContent = value;
  };
  // The static template carries the Plus rows; Classic swaps totals and prices.
  const options = lifeClassicLimitOptions[lifeClassicReferenceSelection().plan];
  rows.forEach(row => {
    const key = row.dataset.localLimitRow;
    if (!validLimit(key)) return;
    const option = options[key];
    const swaps: [string, number][] = [
      ["data-reference-coverage", option.coverage],
      ["data-reference-price", option.price],
    ];
    swaps.forEach(([name, value]) => {
      const element = row.querySelector<HTMLElement>(`[${name}]`);
      if (!element) return;
      const label = (element.textContent ?? "")
        .trim()
        .replace(/\d[\d,]*/, formatNumber(value));
      attribute(element, name, String(value));
      setText(element, label);
    });
  });
  const renderSelection = () => {
    const selected = lifeClassicReferenceSelection().limit;
    rows.forEach(row => {
      const active = row.dataset.localLimitRow === selected;
      attribute(row, "aria-checked", String(active));
      attribute(row, "tabindex", active ? "0" : "-1");
      const classes = (row.getAttribute("class") ?? "")
        .split(/\s+/)
        .filter(name => name && name !== "ds-base-radio-button--checked");
      if (active) classes.push("ds-base-radio-button--checked");
      attribute(row, "class", classes.join(" "));
    });
    inputs.forEach(input => {
      input.checked = input.dataset.localLimitChoice === selected;
    });
  };
  const choose = (key: string | undefined, focus = false) => {
    if (
      !validLimit(key) ||
      !rows.some(row => row.dataset.localLimitRow === key)
    )
      return;
    chooseLifeClassicReferenceLimit(key);
    renderSelection();
    if (focus) rows.find(row => row.dataset.localLimitRow === key)?.focus();
  };
  renderSelection();
  let dialog: HTMLElement | null = null;
  let returnFocus: HTMLElement | null = null;
  let previousOverflow: string | null = null;
  const closeInfo = () => {
    dialog?.remove();
    dialog = null;
    if (previousOverflow !== null) {
      scope.ownerDocument.body.style.overflow = previousOverflow;
      previousOverflow = null;
    }
    returnFocus?.focus();
    returnFocus = null;
  };
  const openInfo = (opener: HTMLElement, key: string) => {
    const row = rows.find(item => item.dataset.localLimitRow === key);
    const amount =
      row
        ?.querySelector<HTMLElement>("[data-reference-coverage]")
        ?.getAttribute("data-reference-coverage") ?? "";
    closeInfo();
    const coverage = scope.querySelector<HTMLElement>(
      "[data-local-coverage-dialog]"
    );
    if (coverage && !coverage.hasAttribute("hidden"))
      coverage
        .querySelector<HTMLElement>("[data-local-coverage-close]")
        ?.click();
    const template = scope.ownerDocument.createElement("template");
    template.innerHTML = lifeClassicLimitInfoMarkup(
      context.locale,
      amount,
      lifeClassicReferenceSelection().plan
    );
    dialog = template.content.firstElementChild as HTMLElement | null;
    if (!dialog) return;
    returnFocus = opener;
    scope.append(dialog);
    dialog.removeAttribute("hidden");
    dialog.setAttribute("aria-hidden", "false");
    previousOverflow = scope.ownerDocument.body.style.overflow;
    scope.ownerDocument.body.style.overflow = "hidden";
    dialog.querySelector<HTMLElement>("[data-local-limit-info-close]")?.focus();
  };
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };
  const click = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !scope.contains(target)) return;
    if (target.closest("[data-local-coverage-open]")) {
      closeInfo();
      return;
    }
    if (
      target.closest("[data-local-limit-info-close]") ||
      target.closest("[data-local-limit-info-backdrop]") ||
      target === dialog
    ) {
      stop(event);
      closeInfo();
      return;
    }
    const more = target.closest<HTMLElement>("[data-local-limit-more]");
    if (more && validLimit(more.dataset.localLimitMore)) {
      stop(event);
      openInfo(more, more.dataset.localLimitMore);
      return;
    }
    if (target.closest("[data-local-limits-back]")) {
      stop(event);
      context.navigate(`/${context.locale}/life-classic/flow/plans`);
      return;
    }
    if (target.closest("[data-local-limits-continue]")) {
      stop(event);
      closeInfo();
      context.navigate(lifeClassicPersonalDetailsPreviewPath(context.locale));
      return;
    }
    const row = target.closest<HTMLElement>("[data-local-limit-row]");
    if (!row) return;
    // A real input keeps its native activation; label clicks are controlled once.
    if (target.matches('input[type="radio"][data-local-limit-choice]')) {
      event.stopPropagation();
      event.stopImmediatePropagation();
    } else stop(event);
    choose(row.dataset.localLimitRow);
  };
  const input = (event: Event) => {
    const target = event.target;
    if (
      target instanceof Element &&
      scope.contains(target) &&
      target.matches('input[type="radio"][data-local-limit-choice]')
    )
      choose((target as HTMLInputElement).dataset.localLimitChoice);
  };
  const keydown = (event: KeyboardEvent) => {
    if (dialog && event.key === "Escape") {
      stop(event);
      closeInfo();
      return;
    }
    if (dialog && event.key === "Tab") {
      const controls = [...dialog.querySelectorAll<HTMLElement>("button")];
      const index = controls.indexOf(
        scope.ownerDocument.activeElement as HTMLElement
      );
      if (event.shiftKey && index <= 0) {
        event.preventDefault();
        controls.at(-1)?.focus();
      } else if (
        !event.shiftKey &&
        (index === -1 || index === controls.length - 1)
      ) {
        event.preventDefault();
        controls[0]?.focus();
      }
      return;
    }
    if (
      !(event.target instanceof Element) ||
      event.target.closest("[data-local-limit-more]")
    )
      return;
    const row = event.target.closest<HTMLElement>("[data-local-limit-row]");
    if (!row || !scope.contains(row)) return;
    const index = rows.indexOf(row);
    let next = index;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = rows.length - 1;
    else if (
      event.key === "ArrowDown" ||
      event.key === (context.locale === "ar" ? "ArrowLeft" : "ArrowRight")
    )
      next = (index + 1) % rows.length;
    else if (
      event.key === "ArrowUp" ||
      event.key === (context.locale === "ar" ? "ArrowRight" : "ArrowLeft")
    )
      next = (index - 1 + rows.length) % rows.length;
    else if (event.key !== " " && event.key !== "Enter") return;
    stop(event);
    choose(rows[next]?.dataset.localLimitRow, true);
  };
  root.addEventListener("click", click, true);
  root.addEventListener("input", input, true);
  root.addEventListener("keydown", keydown);
  const cleanupWidgets = installLifeClassicFlowPlansControls(root, context);
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    root.removeEventListener("click", click, true);
    root.removeEventListener("input", input, true);
    root.removeEventListener("keydown", keydown);
    closeInfo();
    cleanupWidgets();
    for (let i = restores.length - 1; i >= 0; i--) restores[i]();
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
