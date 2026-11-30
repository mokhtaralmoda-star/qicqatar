import { qatarPhoneDigits } from "../local-phone";
import { sourcePhoneError } from "../source-phone-rules";
import { installHomePhoneInput } from "./home-phone-input";
import { boatMarinaPath, installBoatMarinaControls } from "./boat-marina";
import { installBoatMaterialControls } from "./boat-material";
import { installBoatTypeControls } from "./boat-type";
import { installBoatSpeedControls } from "./boat-speed";
import { installBoatDetailsControls } from "./boat-details";

export type BoatLocale = "ar" | "en";
export type BoatPlan = "comprehensive" | "third_party_liability";

export type BoatProductControlContext = {
  locale: BoatLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

export const BOAT_POLICY_WORDINGS: Record<BoatPlan, string> = {
  comprehensive: "https://qic.online/pdf/PleasureOwn_Wordings.pdf",
  third_party_liability: "https://qic.online/pdf/PleasureTP_Wordings.pdf",
};

/**
 * Converts the public Qatar phone presentation to the canonical source digits.
 * The value stays in memory and is never written to a URL or storage.
 */
export function normalizeBoatPhone(value: string): string {
  const subscriber = qatarPhoneDigits(value);
  return subscriber ? `974${subscriber}` : "";
}

export function isValidBoatPhone(value: string): boolean {
  return /^974[3567][0-9]{7}$/.test(normalizeBoatPhone(value));
}

export function boatPhoneError(locale: BoatLocale, value: string): string {
  if (!normalizeBoatPhone(value))
    return locale === "ar" ? "أدخل رقم جوالك" : "Enter your mobile number";
  return sourcePhoneError("boat", locale, value);
}

export function boatPlanForTabIndex(index: number): BoatPlan {
  return index === 1 ? "third_party_liability" : "comprehensive";
}

export function boatPolicyHref(plan: BoatPlan): string {
  return BOAT_POLICY_WORDINGS[plan];
}

function tabPlan(tab: HTMLButtonElement): BoatPlan {
  return boatPlanForTabIndex(tab.dataset.test === "TabQC-1" ? 1 : 0);
}

function findPhone(button: HTMLButtonElement): HTMLInputElement | null {
  const form = button.closest<HTMLElement>(
    ".form-wrapper, [data-local-demo-form], .offer-visitors-prefill"
  );
  return (
    form?.querySelector<HTMLInputElement>('input[data-test="PhoneQC-input"]') ??
    form?.querySelector<HTMLInputElement>('input[data-local-field="phone"]') ??
    null
  );
}

function updatePolicyLink(root: HTMLElement, plan: BoatPlan): void {
  const link = root.querySelector<HTMLAnchorElement>(
    "section#includes-block a.landing-includes__downloads-btn"
  );
  if (!link) return;
  link.href = boatPolicyHref(plan);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.dataset.boatPlan = plan;
}

function selectBoatPlan(root: HTMLElement, tab: HTMLButtonElement): boolean {
  const panelId = tab.dataset.localPanel ?? tab.getAttribute("aria-controls");
  const selectedPanel = panelId ? document.getElementById(panelId) : null;
  if (!selectedPanel || !root.contains(selectedPanel)) return false;
  const group = selectedPanel.dataset.localTabPanel;
  if (!group) return false;
  root
    .querySelectorAll<HTMLElement>("[data-local-tab-panel]")
    .forEach(panel => {
      if (panel.dataset.localTabPanel === group)
        panel.hidden = panel !== selectedPanel;
    });
  root
    .querySelectorAll<HTMLButtonElement>('[data-test^="TabQC-"]')
    .forEach(peer => {
      const peerPanel = document.getElementById(
        peer.dataset.localPanel ?? peer.getAttribute("aria-controls") ?? ""
      );
      if (!peerPanel || peerPanel.dataset.localTabPanel !== group) return;
      const selected = peer === tab;
      peer.classList.toggle("ds-tab--active", selected);
      peer.classList.toggle("active", selected);
      peer.setAttribute("aria-selected", String(selected));
      peer.tabIndex = selected ? 0 : -1;
    });
  updatePolicyLink(root, tabPlan(tab));
  return true;
}

/**
 * Installs only the public boat landing interactions observed in the saved
 * source flow and delegates the local marina shell to its scoped owner.
 * It never submits, persists a phone, or creates a quote/payment result.
 */
export function installBoatProductControls(
  root: HTMLElement,
  context: BoatProductControlContext
): () => void {
  if (
    root.matches('main[data-product-id="boat-flow-marina"]') ||
    root.querySelector('main[data-product-id="boat-flow-marina"]')
  )
    return installBoatMarinaControls(root, context);
  if (
    root.matches('main[data-product-id="boat-flow-material"]') ||
    root.querySelector('main[data-product-id="boat-flow-material"]')
  )
    return installBoatMaterialControls(root, context);
  if (
    root.matches('main[data-product-id="boat-flow-type"]') ||
    root.querySelector('main[data-product-id="boat-flow-type"]')
  )
    return installBoatTypeControls(root, context);
  if (
    root.matches('main[data-product-id="boat-flow-speed"]') ||
    root.querySelector('main[data-product-id="boat-flow-speed"]')
  )
    return installBoatSpeedControls(root, context);
  if (
    root.matches('main[data-product-id="boat-flow-details"]') ||
    root.querySelector('main[data-product-id="boat-flow-details"]')
  )
    return installBoatDetailsControls(root, context);
  const main = root.matches('main[data-product-id="boat"]')
    ? root
    : root.querySelector<HTMLElement>('main[data-product-id="boat"]');
  if (!main || main.dataset.sourceTemplateRecovered === "true") return () => {};

  const phones = Array.from(
    main.querySelectorAll<HTMLInputElement>('input[data-test="PhoneQC-input"]')
  );
  // BoatForm owns its own value in the source. Reuse the same native Qatar
  // component as home, without synchronizing these independent form instances.
  const phoneControls = new Map(
    phones.map(
      phone =>
        [phone, installHomePhoneInput(phone, context.locale, () => {})] as const
    )
  );
  const phonePreviews = phones.map(phone =>
    phone.getAttribute("data-local-preview")
  );
  phones.forEach(phone =>
    phone.setAttribute("data-local-preview", "editable-no-submit")
  );
  const tabs = Array.from(
    main.querySelectorAll<HTMLButtonElement>('[data-test^="TabQC-"]')
  );
  const tabSnapshot = tabs.map(tab => ({
    tab,
    ariaSelected: tab.getAttribute("aria-selected"),
    tabIndex: tab.tabIndex,
    className: tab.className,
  }));
  const panels = Array.from(
    main.querySelectorAll<HTMLElement>("[data-local-tab-panel]")
  ).map(panel => ({ panel, hidden: panel.hidden }));
  const link = main.querySelector<HTMLAnchorElement>(
    "section#includes-block a.landing-includes__downloads-btn"
  );
  const previousLink = link
    ? {
        href: link.getAttribute("href"),
        target: link.getAttribute("target"),
        rel: link.getAttribute("rel"),
        boatPlan: link.getAttribute("data-boat-plan"),
      }
    : null;

  const selected =
    tabs.find(tab => tab.getAttribute("aria-selected") === "true") ?? tabs[0];
  if (selected) updatePolicyLink(main, tabPlan(selected));

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const tab = target.closest<HTMLButtonElement>(
      'button[data-test^="TabQC-"]'
    );
    if (tab && main.contains(tab)) {
      if (selectBoatPlan(main, tab)) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }
    const quote = target.closest<HTMLButtonElement>(
      'button[data-local-action="quote"]'
    );
    if (!quote || !main.contains(quote)) return;
    event.preventDefault();
    event.stopPropagation();
    const phone = findPhone(quote);
    if (!phone) return;
    const controller = phoneControls.get(phone);
    if (!controller) return;
    if (!isValidBoatPhone(phone.value)) {
      controller.showError(boatPhoneError(context.locale, phone.value));
      phone.focus({ preventScroll: true });
      return;
    }
    controller.setValue(phone.value);
    context.navigate(boatMarinaPath(context.locale));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const phone = event.target;
    if (
      event.key !== "Enter" ||
      event.isComposing ||
      !(phone instanceof HTMLInputElement) ||
      !phoneControls.has(phone)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    phone.blur();
    phone
      .closest(".form-wrapper")
      ?.querySelector<HTMLButtonElement>('button[data-local-action="quote"]')
      ?.click();
  };

  // Capture is intentional: Home's generic quote/tab handler must not turn the
  // local marina continuation into a generic quote or invented route.
  main.addEventListener("click", onClick, true);
  main.addEventListener("keydown", onKeyDown, true);

  return () => {
    main.removeEventListener("click", onClick, true);
    main.removeEventListener("keydown", onKeyDown, true);
    phoneControls.forEach(controller => controller.cleanup());
    phones.forEach((phone, index) => {
      const previous = phonePreviews[index];
      if (previous === null) phone.removeAttribute("data-local-preview");
      else phone.setAttribute("data-local-preview", previous);
    });
    tabSnapshot.forEach(snapshot => {
      snapshot.tab.setAttribute("class", snapshot.className);
      if (snapshot.ariaSelected === null)
        snapshot.tab.removeAttribute("aria-selected");
      else snapshot.tab.setAttribute("aria-selected", snapshot.ariaSelected);
      snapshot.tab.tabIndex = snapshot.tabIndex;
    });
    panels.forEach(snapshot => (snapshot.panel.hidden = snapshot.hidden));
    if (link && previousLink) {
      if (previousLink.href === null) link.removeAttribute("href");
      else link.setAttribute("href", previousLink.href);
      if (previousLink.target === null) link.removeAttribute("target");
      else link.setAttribute("target", previousLink.target);
      if (previousLink.rel === null) link.removeAttribute("rel");
      else link.setAttribute("rel", previousLink.rel);
      if (previousLink.boatPlan === null)
        link.removeAttribute("data-boat-plan");
      else link.setAttribute("data-boat-plan", previousLink.boatPlan);
    }
  };
}
