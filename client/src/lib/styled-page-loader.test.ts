import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadStyledPage } from "./styled-page-loader";

class TestLink extends EventTarget {
  rel = "";
  href = "";
  attributes = new Map<string, string>();
  remove = vi.fn();
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

describe("styled page loading", () => {
  let links: TestLink[];
  let appendChild: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    links = [];
    appendChild = vi.fn((link: TestLink) => link);
    vi.stubGlobal("document", {
      head: { appendChild },
      createElement: vi.fn((tag: string) => {
        expect(tag).toBe("link");
        const link = new TestLink();
        links.push(link);
        return link;
      }),
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("keeps resolved HTML pending until the matching CSS actually loads", async () => {
    const html = deferred<string>();
    const shown = vi.fn();
    const assets = loadStyledPage(() => html.promise, "/page-ar.css", {
      "data-original-flow-style": "car",
    });
    const completion = assets.ready.then(shown);
    html.resolve("<main>Arabic page</main>");
    await Promise.resolve();
    await Promise.resolve();
    expect(shown).not.toHaveBeenCalled();
    expect(links[0].href).toBe("/page-ar.css");
    expect(links[0].rel).toBe("stylesheet");
    expect(links[0].attributes.get("data-original-flow-style")).toBe("car");
    links[0].dispatchEvent(new Event("load"));
    await completion;
    expect(shown).toHaveBeenCalledWith("<main>Arabic page</main>");
    assets.release();
  });

  it("also waits for HTML when CSS arrives first", async () => {
    const html = deferred<string>();
    const shown = vi.fn();
    const assets = loadStyledPage(() => html.promise, "/page-en.css");
    const completion = assets.ready.then(shown);
    links[0].dispatchEvent(new Event("load"));
    await Promise.resolve();
    expect(shown).not.toHaveBeenCalled();
    html.resolve("English page");
    await completion;
    expect(shown).toHaveBeenCalledWith("English page");
    assets.release();
  });

  it("subscribes before insertion so an immediate cache hit cannot be missed", async () => {
    appendChild.mockImplementation((link: TestLink) => {
      link.dispatchEvent(new Event("load"));
      return link;
    });
    const assets = loadStyledPage(async () => "cached page", "/cached.css");
    await expect(assets.ready).resolves.toBe("cached page");
    assets.release();
  });

  it("rejects CSS failure and removes the failed sheet instead of showing naked HTML", async () => {
    const assets = loadStyledPage(
      async () => "must not appear",
      "/missing.css"
    );
    const outcome = expect(assets.ready).rejects.toThrow("stylesheet failed");
    links[0].dispatchEvent(new Event("error"));
    await outcome;
    expect(links[0].remove).toHaveBeenCalledTimes(1);
  });

  it("cancels a pending navigation and ignores a late stylesheet event", async () => {
    const old = loadStyledPage(async () => "stale page", "/old.css");
    const outcome = expect(old.ready).rejects.toMatchObject({
      name: "AbortError",
    });
    old.release();
    old.release();
    links[0].dispatchEvent(new Event("load"));
    await outcome;
    expect(links[0].remove).toHaveBeenCalledTimes(1);
  });

  it("releases the stylesheet if the markup import fails", async () => {
    const assets = loadStyledPage(async () => {
      throw new Error("missing markup");
    }, "/unused.css");
    await expect(assets.ready).rejects.toThrow("missing markup");
    expect(links[0].remove).toHaveBeenCalledTimes(1);
  });

  it("permits markup without an optional page-specific stylesheet", async () => {
    const assets = loadStyledPage(async () => "base-styled page");
    await expect(assets.ready).resolves.toBe("base-styled page");
    expect(appendChild).not.toHaveBeenCalled();
    assets.release();
  });
});
