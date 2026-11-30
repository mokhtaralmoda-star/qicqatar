import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  BOAT_NATIVE_CHOICE_CONTRACT,
  BOAT_NATIVE_CHOICE_DEFINITIONS,
  installBoatNativeChoices,
} from "./boat-native-choices";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const fragments = JSON.parse(
  read("../../../../reference/v55-boat-details/native-choice-fragments.json")
) as {
  fragments: Record<
    "port" | "engine" | "usage",
    Record<
      "ar" | "en",
      {
        bodyInnerHTML: string;
        choices: Array<{ index: string; label: string }>;
      }
    >
  >;
  metadata: {
    headers: Record<"port" | "engine" | "usage", Record<"ar" | "en", string>>;
  };
};

const expectedLabels = {
  port: {
    ar: [
      "قطر",
      "المملكة العربية السعودية",
      "الكويت",
      "سلطنة عمان",
      "البحرين",
      "الإمارات العربية المتحدة",
    ],
    en: ["Qatar", "Saudi Arabia", "Kuwait", "Oman", "Bahrain", "U.A.E"],
  },
  engine: { ar: ["داخلي", "خارجي"], en: ["Inboard", "Outboard"] },
  usage: {
    ar: ["استخدام شخصي", "تجاري"],
    en: ["Personal Usage", "Commercial Usage"],
  },
} as const;

describe("bounded v55 boat native choice contract", () => {
  it("keeps exact source order and source labels for all three choice screens", () => {
    for (const kind of ["port", "engine", "usage"] as const) {
      for (const locale of ["ar", "en"] as const) {
        expect(
          BOAT_NATIVE_CHOICE_DEFINITIONS[kind][locale].map(
            choice => choice.label
          )
        ).toEqual(expectedLabels[kind][locale]);
        expect(
          fragments.fragments[kind][locale].choices.map(choice => choice.label)
        ).toEqual(expectedLabels[kind][locale]);
        expect(
          fragments.fragments[kind][locale].choices.map(choice => choice.index)
        ).toEqual(
          expectedLabels[kind][locale].map((_, index) => String(index))
        );
      }
    }
  });

  it("keeps headers separate from the body-inner choice fragments", () => {
    expect(fragments.metadata.headers).toEqual({
      port: { ar: "إختر ميناء التسجيل", en: "Select Port Of Registry" },
      engine: { ar: "إختر محرك القارب", en: "Select Engine" },
      usage: { ar: "إختر نوع المركب", en: "Select Vessel Type" },
    });
    expect(fragments.fragments.port.ar.bodyInnerHTML).toContain(
      'class="col-2 port-flag col-1-mobile"'
    );
    expect(fragments.fragments.engine.en.bodyInnerHTML).toBe(
      '<div class="col-2-bg"><div class="chip">Inboard</div><div class="chip">Outboard</div></div>'
    );
    expect(fragments.fragments.usage.en.bodyInnerHTML).toBe(
      '<div class="col-2-bg"><div class="chip">Personal Usage</div><div class="chip">Commercial Usage</div></div>'
    );
    expect(fragments.fragments.port.en.bodyInnerHTML).not.toMatch(
      /radio|BaseChip|input/i
    );
  });

  it("records only the allowed scoped CSS additions", () => {
    const css = read(
      "../../../../reference/v55-boat-details/native-choice-extra.css"
    );
    expect(css).toMatch(/\.chip\s*\{\s*cursor:\s*pointer;\s*height:\s*48px/);
    expect(css).toMatch(
      /\.chip img\s*\{\s*margin-right:\s*8px;\s*height:\s*16px/
    );
    expect(css).toMatch(/\.chip:focus,\s*\.chip:hover/);
    expect(css).toMatch(/\.col-2\.port-flag \.chip\s*\{\s*padding:\s*0 20px/);
    expect(css).toMatch(
      /\.col-2-bg\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*1fr 1fr;\s*grid-gap:\s*16px/
    );
    expect(css).toMatch(
      /@media\s*\(max-width:\s*550px\)\s*\{[\s\S]*?\.col-2-bg\s*\{\s*grid-template-columns:\s*1fr/
    );
    expect(css).toMatch(
      /\.rtl \.chip img\s*\{\s*margin-right:\s*0;\s*margin-left:\s*8px/
    );
    expect(css).not.toMatch(
      /https?:\/\/|@import|fetch|localStorage|sessionStorage/
    );
  });

  it("declares local display indices and no provider identity in the controller contract", () => {
    expect(BOAT_NATIVE_CHOICE_CONTRACT.choiceAttribute).toBe(
      "data-local-boat-choice"
    );
    expect(BOAT_NATIVE_CHOICE_CONTRACT.callbackShape).toBe(
      "{ index: string; label: string }"
    );
    expect(BOAT_NATIVE_CHOICE_CONTRACT.sourceBoundary).toMatch(
      /DOM\/RAM only.*no provider IDs.*storage.*URLs.*navigation/
    );
    expect(read("./boat-native-choices.ts")).not.toMatch(
      /localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendFormData|providerId|countryCode/
    );
  });
});

const domDescribe = typeof document === "undefined" ? describe.skip : describe;

domDescribe("bounded v55 boat native choice controller", () => {
  function fixture(kind: "port" | "engine" | "usage" = "engine") {
    const root = document.createElement("main");
    const container = document.createElement("div");
    container.className =
      kind === "port" ? "col-2 port-flag col-1-mobile" : "col-2-bg";
    for (const label of expectedLabels[kind].en) {
      const chip = document.createElement("div");
      chip.className = "chip source-chip";
      chip.textContent = label;
      container.appendChild(chip);
    }
    root.appendChild(container);
    return { root, container };
  }

  it("adds direct-chip hooks and invokes one local callback for click and keys", () => {
    const { root, container } = fixture("engine");
    const choices: Array<{ index: string; label: string }> = [];
    let outerClicks = 0;
    root.addEventListener("click", () => outerClicks++);
    const dispose = installBoatNativeChoices(root, {
      locale: "en",
      kind: "engine",
      onChoice: choice => choices.push(choice),
    });
    const [inboard, outboard] = Array.from(container.children) as HTMLElement[];
    expect(inboard.getAttribute("data-local-boat-choice")).toBe("0");
    expect(outboard.getAttribute("data-local-boat-choice")).toBe("1");
    expect(inboard.getAttribute("role")).toBe("button");
    expect(inboard.getAttribute("tabindex")).toBe("0");

    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    inboard.dispatchEvent(click);
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    outboard.dispatchEvent(enter);
    const space = new KeyboardEvent("keydown", {
      key: " ",
      bubbles: true,
      cancelable: true,
    });
    outboard.dispatchEvent(space);

    expect(click.defaultPrevented).toBe(true);
    expect(enter.defaultPrevented).toBe(true);
    expect(space.defaultPrevented).toBe(true);
    expect(outerClicks).toBe(0);
    expect(choices).toEqual([
      { index: "0", label: "Inboard" },
      { index: "1", label: "Outboard" },
      { index: "1", label: "Outboard" },
    ]);
    dispose();
  });

  it("restores original attributes and makes cleanup idempotent", () => {
    const { root, container } = fixture("port");
    const first = container.firstElementChild as HTMLElement;
    first.setAttribute("data-local-boat-choice", "source-index");
    first.setAttribute("role", "link");
    first.setAttribute("tabindex", "-1");
    const sourceClass = first.className;
    const dispose = installBoatNativeChoices(root, {
      locale: "en",
      kind: "port",
      onChoice: () => undefined,
    });
    dispose();
    dispose();
    expect(first.getAttribute("data-local-boat-choice")).toBe("source-index");
    expect(first.getAttribute("role")).toBe("link");
    expect(first.getAttribute("tabindex")).toBe("-1");
    expect(first.className).toBe(sourceClass);
  });

  it("rehydrates a same-locale display label without inventing selected CSS", () => {
    const { root, container } = fixture("engine");
    const [first, second] = Array.from(container.children) as HTMLElement[];
    second.setAttribute("aria-pressed", "mixed");
    const sourceClass = second.className;
    const dispose = installBoatNativeChoices(root, {
      locale: "en",
      kind: "engine",
      initialLabel: "Outboard",
      onChoice: () => undefined,
    });
    expect(first.getAttribute("aria-pressed")).toBe("false");
    expect(second.getAttribute("aria-pressed")).toBe("true");
    expect(second.className).toBe(sourceClass);
    dispose();
    expect(first.hasAttribute("aria-pressed")).toBe(false);
    expect(second.getAttribute("aria-pressed")).toBe("mixed");
  });
});
