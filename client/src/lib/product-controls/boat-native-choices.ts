export type BoatNativeChoiceKind = "port" | "engine" | "usage";
export type BoatNativeChoiceLocale = "ar" | "en";

export type BoatNativeChoice = {
  index: string;
  label: string;
};

export type BoatNativeChoiceOptions = {
  locale: BoatNativeChoiceLocale;
  kind: BoatNativeChoiceKind;
  initialLabel?: string;
  onChoice: (choice: BoatNativeChoice) => void;
};

type ChoiceDefinition = BoatNativeChoice & {
  imageHref?: string;
};

const CHOICE_CONTAINER_SELECTORS: Record<BoatNativeChoiceKind, string> = {
  port: ".col-2.port-flag.col-1-mobile",
  engine: ".col-2-bg",
  usage: ".col-2-bg",
};

const CHOICES: Record<
  BoatNativeChoiceKind,
  Record<BoatNativeChoiceLocale, readonly ChoiceDefinition[]>
> = {
  port: {
    ar: [
      {
        index: "0",
        label: "قطر",
        imageHref: "/qic-product-assets/3b237b34203f14583871.png",
      },
      {
        index: "1",
        label: "المملكة العربية السعودية",
        imageHref: "/qic-product-assets/5d60634bbc77794b73a0.png",
      },
      {
        index: "2",
        label: "الكويت",
        imageHref: "/qic-product-assets/097241919bc8275b6f59.png",
      },
      {
        index: "3",
        label: "سلطنة عمان",
        imageHref: "/qic-product-assets/91277cae8b4a67a293f4.png",
      },
      {
        index: "4",
        label: "البحرين",
        imageHref: "/qic-product-assets/3f592bb83cc3624ab736.png",
      },
      {
        index: "5",
        label: "الإمارات العربية المتحدة",
        imageHref: "/qic-product-assets/2ac5b0d272cd3329c3cb.png",
      },
    ],
    en: [
      {
        index: "0",
        label: "Qatar",
        imageHref: "/qic-product-assets/3b237b34203f14583871.png",
      },
      {
        index: "1",
        label: "Saudi Arabia",
        imageHref: "/qic-product-assets/5d60634bbc77794b73a0.png",
      },
      {
        index: "2",
        label: "Kuwait",
        imageHref: "/qic-product-assets/097241919bc8275b6f59.png",
      },
      {
        index: "3",
        label: "Oman",
        imageHref: "/qic-product-assets/91277cae8b4a67a293f4.png",
      },
      {
        index: "4",
        label: "Bahrain",
        imageHref: "/qic-product-assets/3f592bb83cc3624ab736.png",
      },
      {
        index: "5",
        label: "U.A.E",
        imageHref: "/qic-product-assets/2ac5b0d272cd3329c3cb.png",
      },
    ],
  },
  engine: {
    ar: [
      { index: "0", label: "داخلي" },
      { index: "1", label: "خارجي" },
    ],
    en: [
      { index: "0", label: "Inboard" },
      { index: "1", label: "Outboard" },
    ],
  },
  usage: {
    ar: [
      { index: "0", label: "استخدام شخصي" },
      { index: "1", label: "تجاري" },
    ],
    en: [
      { index: "0", label: "Personal Usage" },
      { index: "1", label: "Commercial Usage" },
    ],
  },
};

const installedContainers = new WeakMap<HTMLElement, () => void>();

function findChoiceContainer(
  root: HTMLElement,
  kind: BoatNativeChoiceKind,
  locale: BoatNativeChoiceLocale
): HTMLElement | null {
  const selector = CHOICE_CONTAINER_SELECTORS[kind];
  const candidates = root.matches(selector)
    ? [root]
    : Array.from(root.querySelectorAll<HTMLElement>(selector));
  const expected = CHOICES[kind][locale];

  return (
    candidates.find(candidate => {
      const chips = directChips(candidate);
      return (
        chips.length === expected.length &&
        chips.every(
          (chip, index) => chip.textContent?.trim() === expected[index].label
        )
      );
    }) ?? null
  );
}

function directChips(container: HTMLElement): HTMLElement[] {
  return Array.from(container.children).filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.classList.contains("chip")
  );
}

function closestDirectChip(
  container: HTMLElement,
  target: EventTarget | null
): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const chip = target.closest<HTMLElement>(".chip");
  return chip && chip.parentElement === container ? chip : null;
}

function noOperation(): void {
  // A stable cleanup function keeps missing or already-disposed screens harmless.
}

/**
 * Owns only the direct source `.chip` controls. The parent shell remains the
 * owner of headers, back/help/phone/locale controls and any local next edge.
 */
export function installBoatNativeChoices(
  root: HTMLElement,
  options: BoatNativeChoiceOptions
): () => void {
  const container = findChoiceContainer(root, options.kind, options.locale);
  if (!container) return noOperation;

  installedContainers.get(container)?.();

  const chips = directChips(container);
  const originalAttributes = chips.map(chip => ({
    chip,
    dataChoice: chip.getAttribute("data-local-boat-choice"),
    role: chip.getAttribute("role"),
    tabIndex: chip.getAttribute("tabindex"),
    pressed: chip.getAttribute("aria-pressed"),
  }));
  let disposed = false;
  let selectedIndex: string | null =
    CHOICES[options.kind][options.locale].find(
      choice => choice.label === options.initialLabel
    )?.index ?? null;
  let callback = options.onChoice;

  chips.forEach((chip, index) => {
    chip.setAttribute("data-local-boat-choice", String(index));
    chip.setAttribute("role", "button");
    chip.setAttribute("tabindex", "0");
    chip.setAttribute("aria-pressed", String(String(index) === selectedIndex));
  });

  const choose = (chip: HTMLElement): void => {
    if (disposed) return;
    const index = chip.getAttribute("data-local-boat-choice");
    if (index === null) return;
    selectedIndex = index;
    chips.forEach(item =>
      item.setAttribute("aria-pressed", String(item === chip))
    );
    callback({ index, label: chip.textContent?.trim() ?? "" });
  };

  const onClick = (event: MouseEvent): void => {
    if (disposed) return;
    const chip = closestDirectChip(container, event.target);
    if (!chip) return;
    event.preventDefault();
    event.stopPropagation();
    choose(chip);
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (disposed || event.isComposing) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    const chip = closestDirectChip(container, event.target);
    if (!chip) return;
    event.preventDefault();
    event.stopPropagation();
    choose(chip);
  };

  container.addEventListener("click", onClick, true);
  container.addEventListener("keydown", onKeyDown, true);

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    container.removeEventListener("click", onClick, true);
    container.removeEventListener("keydown", onKeyDown, true);
    originalAttributes.forEach(
      ({ chip, dataChoice, role, tabIndex, pressed }) => {
        if (dataChoice === null) chip.removeAttribute("data-local-boat-choice");
        else chip.setAttribute("data-local-boat-choice", dataChoice);
        if (role === null) chip.removeAttribute("role");
        else chip.setAttribute("role", role);
        if (tabIndex === null) chip.removeAttribute("tabindex");
        else chip.setAttribute("tabindex", tabIndex);
        if (pressed === null) chip.removeAttribute("aria-pressed");
        else chip.setAttribute("aria-pressed", pressed);
      }
    );
    selectedIndex = null;
    callback = noOperation;
    installedContainers.delete(container);
  };

  installedContainers.set(container, dispose);
  return dispose;
}

export const BOAT_NATIVE_CHOICE_CONTRACT = {
  containerSelectors: CHOICE_CONTAINER_SELECTORS,
  choiceAttribute: "data-local-boat-choice",
  accessibilityDelta: [
    "role=button",
    "tabindex=0",
    "Enter/Space key activation",
    "aria-pressed same-flow re-entry without invented selected CSS",
  ],
  callbackShape: "{ index: string; label: string }",
  sourceBoundary:
    "DOM/RAM only; no provider IDs, requests, storage, URLs, quote, or navigation",
} as const;

export const BOAT_NATIVE_CHOICE_DEFINITIONS = CHOICES;
