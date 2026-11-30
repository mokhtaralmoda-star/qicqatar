import { describe, expect, it } from "vitest";
import {
  installLifeClassicStickyForm,
  lifeClassicFormIsSticky,
} from "./life-classic-sticky-form";

class Slot {
  children: Slot[] = [];
  parentElement: Slot | null = null;
  className = "";
  attrs = new Map<string, string>();
  get parentNode() {
    return this.parentElement;
  }
  get nextSibling() {
    return null;
  }
  get firstElementChild() {
    return this.children[0] ?? null;
  }
  classList = {
    toggle: (name: string, force: boolean) => {
      const names = new Set(this.className.split(/\s+/).filter(Boolean));
      if (force) names.add(name);
      else names.delete(name);
      this.className = [...names].join(" ");
    },
  };
  append(child: Slot) {
    if (child.parentElement)
      child.parentElement.children = child.parentElement.children.filter(
        x => x !== child
      );
    this.children.push(child);
    child.parentElement = this;
  }
  insertBefore(child: Slot) {
    this.append(child);
  }
  getAttribute(name: string) {
    return this.attrs.get(name) ?? null;
  }
  setAttribute(name: string, value: string) {
    this.attrs.set(name, value);
  }
  removeAttribute(name: string) {
    this.attrs.delete(name);
  }
  querySelector() {
    return this.children[0] ?? null;
  }
}

describe("source classic form teleport", () => {
  it("uses the published 1087px and 0.1px boundaries", () => {
    expect(lifeClassicFormIsSticky(1087, 900)).toBe(false);
    expect(lifeClassicFormIsSticky(1088, 0)).toBe(false);
    expect(lifeClassicFormIsSticky(1088, 0.09)).toBe(false);
    expect(lifeClassicFormIsSticky(1088, 0.1)).toBe(true);
  });
  it("moves the same form node, preserves its contents, returns it on mobile/top and cleans up", () => {
    const hero = new Slot(),
      rail = new Slot(),
      target = new Slot(),
      form = new Slot();
    hero.className = "offer-life-classic__form";
    hero.append(form);
    rail.append(target);
    form.setAttribute("local-test-content", "unchanged");
    const listeners = new Map<string, () => void>();
    const view = {
      innerWidth: 1534,
      scrollY: 0,
      addEventListener: (type: string, fn: () => void) =>
        listeners.set(type, fn),
      removeEventListener: (type: string) => listeners.delete(type),
    };
    const root = {
      ownerDocument: { defaultView: view },
      querySelector: (selector: string) =>
        selector === ".main__form" ? rail : hero,
    } as unknown as HTMLElement;
    const cleanup = installLifeClassicStickyForm(root);
    expect(form.parentElement).toBe(hero);
    view.scrollY = 1000;
    listeners.get("scroll")?.();
    expect(form.parentElement).toBe(target);
    expect(target.className).toContain("main__form-wrapper");
    expect(form.getAttribute("local-test-content")).toBe("unchanged");
    view.innerWidth = 375;
    listeners.get("resize")?.();
    expect(form.parentElement).toBe(hero);
    view.innerWidth = 1534;
    listeners.get("resize")?.();
    expect(form.parentElement).toBe(target);
    view.scrollY = 0;
    listeners.get("scroll")?.();
    expect(form.parentElement).toBe(hero);
    cleanup();
    cleanup();
    expect(listeners.size).toBe(0);
    expect(hero.className).toBe("offer-life-classic__form");
    expect(target.className).toBe("");
    expect(form.getAttribute("data-life-classic-form-mode")).toBeNull();
  });
});
