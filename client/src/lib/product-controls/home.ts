import { formatQatarPhone, qatarPhoneDigits } from "../local-phone";
import { sourcePhoneError } from "../source-phone-rules";
import {
  installHomePhoneInput,
  isValidHomePhone,
  type HomePhoneInput,
} from "./home-phone-input";
import { installHomeArticles } from "./home-articles";
import { installHomePropertyControls } from "./home-property";
import { installHomeQuoteControls } from "./home-quote";
import { installHomeCoverageControls } from "./home-coverage";
import { installHomeScrollHeader } from "./home-scroll-header";

export type HomeProductControlContext = {
  locale: "ar" | "en";
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

const HOME_ROOT_SELECTOR = 'main[data-product-id="home"]';
const PHONE_SELECTOR =
  'input[data-test="PhoneQC-input"], input[data-local-field="phone"]';
const COVERAGE_TABS_SELECTOR = ".landing-includes .ds-tab";
const COVERAGE_PANELS_SELECTOR =
  ".landing-includes .landing-includes__wrapper[data-local-tab-panel]";

const copy = {
  ar: "أدخل رقم جوالك",
  en: "Enter your mobile number",
} as const;

function within<T extends Element>(
  root: HTMLElement,
  selector: string
): T | null {
  if (root.matches(selector)) return root as unknown as T;
  return root.querySelector<T>(selector);
}

function captureAttributes(
  element: Element,
  names: readonly string[]
): Map<string, string | null> {
  return new Map(names.map(name => [name, element.getAttribute(name)]));
}

function restoreAttributes(
  element: Element,
  attributes: Map<string, string | null>
): void {
  attributes.forEach((value, name) => {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  });
}

/**
 * The public home validator normalizes the Qatar prefix before checking the
 * local subscriber digits. This helper deliberately exposes only that local,
 * non-persistent normalization for focused tests and parent integrations.
 */
export function normalizeHomePhone(value: string): string {
  return qatarPhoneDigits(value);
}

export function formatHomePhone(value: string): string {
  return formatQatarPhone(value);
}

export function homePhoneError(locale: "ar" | "en"): string {
  return copy[locale];
}

export function homeCoveragePanelId(
  locale: "ar" | "en",
  index: number
): string {
  return `home-${locale}-tab-${index}`;
}

type TabSnapshot = {
  element: HTMLButtonElement;
  className: string;
  attributes: Map<string, string | null>;
  tabIndex: number;
};

type PanelSnapshot = {
  element: HTMLElement;
  className: string;
  attributes: Map<string, string | null>;
  hidden: boolean;
};

function installCoverageTabs(
  root: HTMLElement,
  locale: "ar" | "en"
): {
  tabs: HTMLButtonElement[];
  panels: HTMLElement[];
  activate: (tab: HTMLButtonElement) => void;
  cleanup: () => void;
} {
  const tabs = Array.from(
    root.querySelectorAll<HTMLButtonElement>(COVERAGE_TABS_SELECTOR)
  );
  const panels = Array.from(
    root.querySelectorAll<HTMLElement>(COVERAGE_PANELS_SELECTOR)
  );
  const tabSnapshots: TabSnapshot[] = tabs.map(element => ({
    element,
    className: element.className,
    attributes: captureAttributes(element, [
      "aria-controls",
      "aria-selected",
      "role",
      "data-local-panel",
    ]),
    tabIndex: element.tabIndex,
  }));
  const panelSnapshots: PanelSnapshot[] = panels.map(element => ({
    element,
    className: element.className,
    attributes: captureAttributes(element, ["aria-hidden", "role"]),
    hidden: element.hidden,
  }));

  const panelForTab = (tab: HTMLButtonElement, index: number) => {
    const explicitId =
      tab.dataset.localPanel || tab.getAttribute("aria-controls") || "";
    const expectedId = explicitId || homeCoveragePanelId(locale, index);
    const byId = expectedId
      ? root.ownerDocument.getElementById(expectedId)
      : null;
    if (byId && root.contains(byId)) return byId as HTMLElement;
    return panels[index] ?? null;
  };

  const activate = (tab: HTMLButtonElement) => {
    const index = tabs.indexOf(tab);
    if (index < 0) return;
    const selectedPanel = panelForTab(tab, index);
    if (!selectedPanel) return;
    const group = selectedPanel.dataset.localTabPanel;
    const relatedPanels = group
      ? panels.filter(panel => panel.dataset.localTabPanel === group)
      : panels;
    const relatedTabs = tabs.filter(candidate => {
      const candidatePanel = panelForTab(candidate, tabs.indexOf(candidate));
      return !group || candidatePanel?.dataset.localTabPanel === group;
    });

    relatedPanels.forEach(panel => {
      const selected = panel === selectedPanel;
      panel.hidden = !selected;
      panel.setAttribute("aria-hidden", String(!selected));
      panel.setAttribute("role", "tabpanel");
    });
    relatedTabs.forEach(candidate => {
      const selected = candidate === tab;
      const candidatePanel = panelForTab(candidate, tabs.indexOf(candidate));
      candidate.classList.toggle("ds-tab--active", selected);
      candidate.classList.toggle("ds-tab--solid", true);
      candidate.setAttribute("aria-selected", String(selected));
      candidate.setAttribute("role", "tab");
      candidate.tabIndex = selected ? 0 : -1;
      if (candidatePanel?.id) {
        candidate.setAttribute("aria-controls", candidatePanel.id);
        candidate.dataset.localPanel = candidatePanel.id;
      }
    });
  };

  return {
    tabs,
    panels,
    activate,
    cleanup: () => {
      tabSnapshots.forEach(snapshot => {
        snapshot.element.className = snapshot.className;
        snapshot.element.tabIndex = snapshot.tabIndex;
        restoreAttributes(snapshot.element, snapshot.attributes);
      });
      panelSnapshots.forEach(snapshot => {
        snapshot.element.className = snapshot.className;
        snapshot.element.hidden = snapshot.hidden;
        restoreAttributes(snapshot.element, snapshot.attributes);
      });
    },
  };
}

/**
 * Install only the observed public home interactions. The installer never
 * stores or transmits the phone and deliberately lets an already-mounted
 * generic boundary handler decide what to do with a complete phone number.
 */
export function installHomeControls(
  root: HTMLElement,
  context: HomeProductControlContext
): () => void {
  const homeRoot = within<HTMLElement>(root, HOME_ROOT_SELECTOR);
  // Captured property steps (`home-flow-property`) have their own controls.
  if (!homeRoot)
    return (
      installHomeQuoteControls(root, context) ??
      installHomeCoverageControls(root, context) ??
      installHomePropertyControls(root, context)
    );

  const phones: HomePhoneInput[] = [];
  const syncPhones = (value: string, origin: HTMLInputElement) => {
    phones.forEach(controller => {
      if (controller.phone !== origin) controller.setValue(value);
    });
  };
  homeRoot.querySelectorAll<HTMLInputElement>(PHONE_SELECTOR).forEach(phone => {
    phones.push(installHomePhoneInput(phone, context.locale, syncPhones));
  });
  const cleanupArticles = installHomeArticles(homeRoot, context.locale);
  const tabs = installCoverageTabs(homeRoot, context.locale);
  const cleanupHeader = installHomeScrollHeader(root, homeRoot, context.locale);

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const tab = target.closest<HTMLButtonElement>(COVERAGE_TABS_SELECTOR);
    if (tab && homeRoot.contains(tab)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      tabs.activate(tab);
      return;
    }

    const cta = target.closest<HTMLElement>(
      '.form-wrapper [data-local-action="demo"], .form-wrapper button.ds-base-button--primary'
    );
    if (!cta || !homeRoot.contains(cta)) return;
    const form = cta.closest(".form-wrapper");
    const controller = phones.find(candidate =>
      form?.contains(candidate.phone)
    );
    if (!controller || isValidHomePhone(controller.phone.value)) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    controller.showError(
      sourcePhoneError("home", context.locale, controller.phone.value)
    );
    controller.phone.focus({ preventScroll: true });
  };

  homeRoot.addEventListener("click", onClick, true);

  return () => {
    homeRoot.removeEventListener("click", onClick, true);
    phones.forEach(controller => controller.cleanup());
    cleanupHeader();
    tabs.cleanup();
    cleanupArticles();
  };
}
