import {
  BUSINESS_REQUIRED_COVERAGE,
  businessAddonSelection,
  businessCoverageSelection,
  businessDetailsDraft,
  toggleBusinessAddon,
  toggleBusinessCoverage,
} from "./details-store";
import { formatBusinessPhone } from "./details";
import { BUSINESS_TYPE_OPTIONS } from "../business-options";
/**
 * Local copy of the «Choose coverage» and «Choose add-ons» steps of the
 * business shield flow (b2b.qic.online/en/bs-inquiry/coverage/{selection,addons}).
 * Selection lives in RAM only; nothing is sent.
 */
export type BusinessCoverageContext = {
  locale: "ar" | "en";
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};
type Cleanup = () => void;
/** Every card of the source «Choose coverage» step, in source order. */
export const BUSINESS_COVERAGE_ITEMS = [
  { key: "property-all-risk", name: "Property all risk" },
  { key: "cyber", name: "Cyber insurance" },
  { key: "third-party", name: "Third party liability" },
  { key: "interruption", name: "Business Interruption" },
  { key: "money", name: "Money in safe & transit" },
  { key: "fidelity", name: "Fidelity guarantee" },
  { key: "group-accident", name: "Group personal accident" },
  { key: "workmen", name: "Workmen compensation" },
  { key: "machinery", name: "Machinery breakdown" },
  { key: "electronic", name: "Electronic equipment breakdown" },
  { key: "professional", name: "Professional indemnity" },
  { key: "contractors-plant", name: "Contractors plant & equipment" },
] as const;
type CoverageKey = (typeof BUSINESS_COVERAGE_ITEMS)[number]["key"];
const CORE: CoverageKey[] = [
  "property-all-risk",
  "cyber",
  "third-party",
  "interruption",
  "money",
  "fidelity",
  "group-accident",
  "workmen",
];
const WITH_PLANT: CoverageKey[] = [...CORE, "machinery", "electronic"];
/** Coverage cards per business type (source behaviour, captured per type). */
export const BUSINESS_TYPE_COVERAGE: Record<string, CoverageKey[]> = {
  Shops: WITH_PLANT,
  Restaurants: WITH_PLANT,
  Clinics: WITH_PLANT,
  Offices: [...WITH_PLANT, "professional"],
  Schools: [...WITH_PLANT, "professional"],
  Contractors: [...WITH_PLANT, "contractors-plant"],
  Garages: ["property-all-risk", "cyber", "third-party", "workmen"],
  Saloons: CORE,
  Gyms: CORE,
};
/** Unknown / empty type (e.g. a direct visit): the source falls back to four covers. */
export const BUSINESS_FALLBACK_COVERAGE: CoverageKey[] = [
  "property-all-risk",
  "cyber",
  "third-party",
  "workmen",
];
export type BusinessAddon = { key: string; name: string; text: string };
const addon = (name: string, text: string): BusinessAddon => ({
  key: name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, ""),
  name,
  text,
});
const SPOILAGE = addon(
  "Stock spoilage",
  "Covers perishable goods (food, drinks) if refrigerators fails"
);
const PORTABLE = addon(
  "Portable equipment",
  "Covers laptops, phones, and tools taken off-site"
);
/** Add-on cards per business type (source behaviour, captured per type). */
export const BUSINESS_TYPE_ADDONS: Record<string, BusinessAddon[]> = {
  Shops: [
    addon(
      "Business bikes & scooter",
      "Protects company bicycles and e-scooters against theft or work accidents"
    ),
    SPOILAGE,
  ],
  Restaurants: [
    SPOILAGE,
    addon(
      "Food poisoning liability",
      "Pays claims if customers get sick from your food"
    ),
    addon(
      "Liquor liability",
      "Covers incidents involving alcohol served at your business"
    ),
    addon(
      "Hibachi cooking risks",
      "Specialized coverage for restaurants with live flame cooking shows at tables"
    ),
    addon(
      "Entertainment liability",
      "Protects against injuries during shows or events"
    ),
  ],
  Offices: [
    PORTABLE,
    addon(
      "Staff belongings",
      "Insures staff belongings (phones, bags, etc.) at work from theft and damage"
    ),
    addon(
      "Customer property",
      "Insures client goods temporarily in your care for repairs or storage"
    ),
  ],
  Contractors: [
    addon(
      "Offshore work & equipment",
      "Here is a brief but informative description that summarizes what this cover includes"
    ),
    addon(
      "Offshore workmen",
      "Extends worker injury coverage for employees on ships/oil rigs"
    ),
    addon(
      "Offshore liability",
      "Covers legal risks for injuries, pollution, or damage during marine/oilfield projects"
    ),
    addon(
      "Client site property",
      "Covers damage to client's buildings/structures near your work site"
    ),
    addon(
      "Equipment liability",
      "Extra protection for equipment-related injuries or damage to third parties"
    ),
  ],
  Schools: [
    PORTABLE,
    addon(
      "Student injury",
      "Protects schools/trainers if students are injured during courses or activities"
    ),
    addon(
      "School trip accidents",
      "Accident coverage for students during school-organized trips or events"
    ),
    addon(
      "Media liability",
      "Protects against lawsuits over ads or social media posts"
    ),
  ],
  Garages: [
    addon(
      "Customer vehicles",
      "Insures customer vehicles temporarily in your garage/storage (mechanics, valet)"
    ),
  ],
};
export function businessCoverageFor(type: string): CoverageKey[] {
  return BUSINESS_TYPE_COVERAGE[type] ?? BUSINESS_FALLBACK_COVERAGE;
}
export function businessAddonsFor(type: string): BusinessAddon[] {
  return BUSINESS_TYPE_ADDONS[type] ?? [];
}
/** Router page of every cover (source map: ids 9-12 share the «Other coverage» page). */
export const BUSINESS_COVER_ROUTE: Record<string, string> = {
  "property-all-risk": "property-all-risks",
  cyber: "cybersecurity",
  "third-party": "third-party-liability",
  interruption: "business-interruption",
  money: "money-insurance",
  fidelity: "fidelity-guarantee",
  "group-accident": "group-personal-accident",
  workmen: "workmen-compensation",
  machinery: "other",
  electronic: "other",
  professional: "other",
  "contractors-plant": "other",
};
/** Selected covers in master order. */
export function businessSelectedCovers(): ReadonlyArray<{
  key: string;
  name: string;
}> {
  const picked = businessCoverageSelection();
  return BUSINESS_COVERAGE_ITEMS.filter(item => picked.includes(item.key));
}
/** Unique cover pages of the selected covers, in master order. */
export function businessCoverRoutes(): string[] {
  const routes = businessSelectedCovers().map(
    item => BUSINESS_COVER_ROUTE[item.key]
  );
  return Array.from(new Set(routes));
}
export const BUSINESS_COVERAGE_NOTICE = {
  ar: "معاينة محلية: خطوة «Cover details» (تفاصيل كل تغطية) في الأصل غير مضافة بعد، ولم يُرسل أي شيء ولم تُحفظ أي بيانات.",
  en: "Local preview: the source «Cover details» step (per-coverage details) is not added yet. Nothing was sent and no data was stored.",
} as const;
const PLUS_SVG =
  '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="20" height="20" style="display: inline-block; min-width: 20px; min-height: 20px;" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3ZM1 12C1 5.92487 5.92487 1 12 1C18.0751 1 23 5.92487 23 12C23 18.0751 18.0751 23 12 23C5.92487 23 1 18.0751 1 12ZM12 7C12.5523 7 13 7.44772 13 8V11H16C16.5523 11 17 11.4477 17 12C17 12.5523 16.5523 13 16 13H13V16C13 16.5523 12.5523 17 12 17C11.4477 17 11 16.5523 11 16V13H8C7.44772 13 7 12.5523 7 12C7 11.4477 7.44772 11 8 11H11V8C11 7.44772 11.4477 7 12 7Z" fill="var(--ds-button-icon-color)"></path></svg>';
const CHECK_SVG =
  '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="20" height="20" style="display: inline-block; min-width: 20px; min-height: 20px;" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M18.2071 7.29289C18.5976 7.68342 18.5976 8.31658 18.2071 8.70711L11.2071 15.7071C10.8166 16.0976 10.1834 16.0976 9.79289 15.7071L5.79289 11.7071C5.40237 11.3166 5.40237 10.6834 5.79289 10.2929C6.18342 9.90237 6.81658 9.90237 7.20711 10.2929L10.5 13.5858L16.7929 7.29289C17.1834 6.90237 17.8166 6.90237 18.2071 7.29289Z" fill="var(--ds-button-icon-color)"></path></svg>';
function toggleButtonHtml(button: HTMLButtonElement, added: boolean): void {
  button.classList.toggle("ds-base-button--secondary", added);
  button.classList.toggle("ds-base-button--primary", !added);
  const content = button.querySelector<HTMLElement>(".ds-base-button__content");
  if (!content) return;
  const label = added ? "Added" : "Add";
  const icon = added ? CHECK_SVG : PLUS_SVG;
  content.innerHTML = `${icon}<!----><span class="ds-base-button__content-inner">${label}</span><!---->`;
}
function typeName(draft: { businessType: string }): string {
  return (
    BUSINESS_TYPE_OPTIONS.find(option => option.en === draft.businessType)
      ?.en ?? draft.businessType
  );
}
export function fillSummary(main: HTMLElement): void {
  const draft = businessDetailsDraft();
  const set = (selector: string, text: string) => {
    const node = main.querySelector<HTMLElement>(selector);
    if (node) node.textContent = text;
  };
  set(".company-bar__details-heading", draft.companyName);
  set(".company-bar__type", typeName(draft));
  set("[data-local-bar-address]", draft.officeAddress);
  set("[data-local-bar-email]", draft.email);
  set(
    "[data-local-bar-phone]",
    draft.phone ? formatBusinessPhone(draft.phone) : ""
  );
}
export function installHelp(main: HTMLElement, disposers: Cleanup[]): void {
  const modal = main.querySelector<HTMLElement>("[data-local-help-modal]");
  const button = main.querySelector<HTMLElement>(
    '[data-test="need-help-button"]'
  );
  if (!modal || !button) return;
  const listen = (
    target: EventTarget,
    name: string,
    handler: (event: never) => void
  ) => {
    target.addEventListener(name, handler as EventListener);
    disposers.push(() =>
      target.removeEventListener(name, handler as EventListener)
    );
  };
  const close = () => {
    modal.style.display = "none";
  };
  listen(button, "click", (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    modal.style.display = "";
  });
  listen(modal, "click", (event: MouseEvent) => {
    const target = event.target as Element | null;
    if (!target) return;
    if (
      target.closest(".ds-modal__close-btn") ||
      target.classList.contains("ds-modal__backdrop")
    ) {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (target.closest("button.ds-base-button--outline")) {
      event.preventDefault();
      event.stopPropagation();
      // User request: no external hand-off (tel:) from this site.
    }
  });
  listen(document, "keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape" && modal.style.display !== "none") close();
  });
}
export function installBusinessCoverage(
  main: HTMLElement,
  context: BusinessCoverageContext
): Cleanup {
  const step = main.dataset.businessStep;
  if (step !== "selection" && step !== "addons") return () => {};
  const disposers: Cleanup[] = [];
  const base = `/${context.locale}/bs-inquiry`;
  const isSelection = step === "selection";
  const type = businessDetailsDraft().businessType;
  const coverageKeys: string[] = businessCoverageFor(type);
  const addonList = businessAddonsFor(type);
  const items: ReadonlyArray<{ key: string; name: string }> = isSelection
    ? coverageKeys.map(
        key => BUSINESS_COVERAGE_ITEMS.find(item => item.key === key)!
      )
    : addonList;
  const selected = () =>
    isSelection ? businessCoverageSelection() : businessAddonSelection();
  const wrapper = main.querySelector<HTMLElement>(
    isSelection ? ".coverage-selection__wrapper" : ".coverage-addons__wrapper"
  );
  const pool = Array.from(
    wrapper?.querySelectorAll<HTMLElement>(":scope > article") ?? []
  );
  const decode = (text: string) => text.replace(/&amp;/g, "&");
  let cards: HTMLElement[] = [];
  if (isSelection) {
    const byName = new Map(
      pool.map(card => [
        decode(card.querySelector("h6")?.textContent ?? ""),
        card,
      ])
    );
    cards = items.map(item => byName.get(item.name)!).filter(Boolean);
    pool.forEach(card => card.remove());
    cards.forEach(card => wrapper?.appendChild(card));
  } else if (wrapper && pool[0]) {
    const proto = pool[0];
    pool.forEach(card => card.remove());
    cards = addonList.map(entry => {
      const card = proto.cloneNode(true) as HTMLElement;
      const heading = card.querySelector("h6");
      const text = card.querySelector(".coverage-card__description");
      if (heading) heading.textContent = entry.name;
      if (text) text.textContent = entry.text;
      wrapper.appendChild(card);
      return card;
    });
  }
  const counter = main.querySelector<HTMLElement>(
    ".company-bar__footer .heading-6"
  );
  const list = main.querySelector<HTMLElement>(".company-bar__body ul");
  const itemTemplate = list
    ?.querySelector<HTMLElement>("li")
    ?.cloneNode(true) as HTMLElement | undefined;
  const sync = () => {
    cards.forEach((card, index) => {
      const item = items[index];
      const button = card.querySelector<HTMLButtonElement>("button");
      if (!item || !button) return;
      const added = selected().includes(item.key);
      if (button.classList.contains("ds-base-button--secondary") !== added)
        toggleButtonHtml(button, added);
      button.dataset.localKey = item.key;
    });
    if (counter)
      counter.textContent = `${selected().length} of ${items.length} added`;
    if (!isSelection && list && itemTemplate) {
      list.innerHTML = "";
      for (const key of coverageKeys) {
        if (!businessCoverageSelection().includes(key)) continue;
        const li = itemTemplate.cloneNode(true) as HTMLElement;
        const name = li.querySelector("p");
        if (name)
          name.textContent =
            BUSINESS_COVERAGE_ITEMS.find(item => item.key === key)?.name ?? "";
        list.appendChild(li);
      }
    }
  };
  const listen = (
    target: EventTarget,
    name: string,
    handler: (event: never) => void,
    capture = false
  ) => {
    target.addEventListener(name, handler as EventListener, capture);
    disposers.push(() =>
      target.removeEventListener(name, handler as EventListener, capture)
    );
  };
  listen(
    main,
    "click",
    (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      const stop = () => {
        event.preventDefault();
        event.stopPropagation();
      };
      const cardButton = target.closest<HTMLButtonElement>(
        ".coverage-card button"
      );
      if (cardButton && main.contains(cardButton)) {
        stop();
        const key = cardButton.dataset.localKey;
        if (key && key !== BUSINESS_REQUIRED_COVERAGE) {
          if (isSelection) toggleBusinessCoverage(key);
          else toggleBusinessAddon(key);
          sync();
        }
        return;
      }
      if (target.closest(".flow-section__button-back")) {
        stop();
        context.navigate(
          isSelection ? `${base}/details` : `${base}/coverage/selection`
        );
        return;
      }
      if (target.closest(".company-bar__footer-action button")) {
        stop();
        if (isSelection) context.navigate(`${base}/coverage/addons`);
        else
          context.navigate(
            `${base}/coverage/${businessCoverRoutes()[0] ?? "property-all-risks"}`
          );
      }
    },
    true
  );
  fillSummary(main);
  sync();
  installHelp(main, disposers);
  return () => {
    for (const dispose of disposers.splice(0)) dispose();
  };
}
