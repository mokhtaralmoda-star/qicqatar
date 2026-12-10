import type { TravelLocale } from "./travel";

export type TravelParty = { adults: number; children: number };
export const MAX_TRAVELERS = 30;

export function validTravelersTotal(value: string | null): number {
  const total = Number(value);
  return value &&
    /^\d+$/.test(value) &&
    Number.isInteger(total) &&
    total >= 1 &&
    total <= MAX_TRAVELERS
    ? total
    : 1;
}

export function changeTravelParty(
  party: TravelParty,
  group: keyof TravelParty,
  delta: number
): TravelParty {
  const minimum = group === "adults" ? 1 : 0;
  const maximum =
    MAX_TRAVELERS - party[group === "adults" ? "children" : "adults"];
  return {
    ...party,
    [group]: Math.min(maximum, Math.max(minimum, party[group] + delta)),
  };
}

export function travelPartySummary(
  locale: TravelLocale,
  total: number
): string {
  return total === 1
    ? locale === "ar"
      ? "شخص واحد"
      : "1 person"
    : locale === "ar"
      ? `شخصان ${total}`
      : `${total} people`;
}

// These paths are the public source counter icons, not a generated substitute.
const MINUS_PATH =
  "M4 12C4 11.4477 4.44772 11 5 11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H5C4.44772 13 4 12.5523 4 12Z";
const PLUS_PATH =
  "M12 6C12.5523 6 13 6.44772 13 7V11H17C17.5523 11 18 11.4477 18 12C18 12.5523 17.5523 13 17 13H13V17C13 17.5523 12.5523 18 12 18C11.4477 18 11 17.5523 11 17V13H7C6.44772 13 6 12.5523 6 12C6 11.4477 6.44772 11 7 11H11V7C11 6.44772 11.4477 6 12 6Z";

export function makeTravelersPopup(
  document: Document,
  locale: TravelLocale
): HTMLElement {
  const mobile = (document.defaultView?.innerWidth ?? 1280) <= 768;
  const make = (tag: string, className: string, scope = "c7cd744c") => {
    const element = document.createElement(tag);
    element.className = className;
    element.setAttribute(`data-v-${scope}`, "");
    return element;
  };
  const popup = make("div", "travellers-widget__popup");
  popup.setAttribute("data-local-travel-popup", "travelers");
  popup.setAttribute("role", "dialog");
  popup.setAttribute("aria-label", locale === "ar" ? "المسافرون" : "Travelers");
  popup.dir = locale === "ar" ? "rtl" : "ltr";
  const container = make("div", "travellers-widget__popup-container");
  const header = make("div", "travellers-widget__popup-header");
  header.setAttribute("data-local-travel-mobile", "");
  const title = make("p", "");
  title.textContent = locale === "ar" ? "المسافرون" : "Travelers";
  const close = make("div", "travellers-widget__popup-header-close");
  close.setAttribute("role", "button");
  close.tabIndex = 0;
  close.setAttribute("data-local-travel-travelers-close", "");
  close.setAttribute("aria-label", locale === "ar" ? "إغلاق" : "Close");
  const closeSvg = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "svg"
  );
  closeSvg.setAttribute("width", "24");
  closeSvg.setAttribute("height", "24");
  closeSvg.setAttribute("viewBox", "0 0 24 24");
  closeSvg.setAttribute("aria-hidden", "true");
  closeSvg.style.cssText =
    "display: inline-block; min-width: 24px; min-height: 24px;";
  const closePath = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "path"
  );
  closePath.setAttribute(
    "d",
    "M5.29289 5.29289C5.68342 4.90237 6.31658 4.90237 6.70711 5.29289L12 10.5858L17.2929 5.29289C17.6834 4.90237 18.3166 4.90237 18.7071 5.29289C19.0976 5.68342 19.0976 6.31658 18.7071 6.70711L13.4142 12L18.7071 17.2929C19.0976 17.6834 19.0976 18.3166 18.7071 18.7071C18.3166 19.0976 17.6834 19.0976 17.2929 18.7071L12 13.4142L6.70711 18.7071C6.31658 19.0976 5.68342 19.0976 5.29289 18.7071C4.90237 18.3166 4.90237 17.6834 5.29289 17.2929L10.5858 12L5.29289 6.70711C4.90237 6.31658 4.90237 5.68342 5.29289 5.29289Z"
  );
  closePath.setAttribute("fill", "#858899");
  closeSvg.appendChild(closePath);
  close.appendChild(closeSvg);
  header.append(title, close);
  container.appendChild(header);
  const counters = make("div", "travellers-widget__counter");
  (["adults", "children"] as const).forEach(group => {
    const row = make("div", "amount-counter", "b83ea2f8");
    row.setAttribute("data-v-c7cd744c", "");
    const info = make("div", "amount-counter__info", "b83ea2f8");
    const label = make("div", "amount-counter__title", "b83ea2f8");
    label.textContent =
      locale === "ar"
        ? group === "adults"
          ? "راشدين"
          : "أطفال"
        : group === "adults"
          ? "Adults"
          : "Children";
    const desc = make("div", "amount-counter__desc", "b83ea2f8");
    desc.textContent =
      locale === "ar"
        ? group === "adults"
          ? "18 إلى 70 سنة"
          : "0 إلى 17 سنة"
        : group === "adults"
          ? "18–70 years"
          : "0–17 years";
    info.append(label, desc);
    const counter = make("div", "ds-base-counter", "b83ea2f8");
    ([-1, 1] as const).forEach((delta, index) => {
      if (index === 1) {
        const amount = document.createElement("div");
        amount.className = "ds-base-counter__amount heading-6";
        amount.dataset.localTravelPartyCount = group;
        counter.appendChild(amount);
      }
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ds-base-counter__btn";
      button.dataset.test =
        delta === 1 ? "CounterQC-increase" : "CounterQC-decrease";
      button.dataset.localTravelPartyGroup = group;
      button.dataset.localTravelPartyDelta = String(delta);
      button.setAttribute(
        "aria-label",
        `${delta === 1 ? (locale === "ar" ? "زيادة" : "Increase") : locale === "ar" ? "تقليل" : "Decrease"} ${label.textContent}`
      );
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("width", "24");
      svg.setAttribute("height", "24");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("fill", "none");
      svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path"
      );
      path.setAttribute("fill-rule", "evenodd");
      path.setAttribute("clip-rule", "evenodd");
      path.setAttribute("d", delta === 1 ? PLUS_PATH : MINUS_PATH);
      path.setAttribute("fill", delta === 1 ? "#1C1C1C" : "#A2A5B2");
      svg.appendChild(path);
      button.appendChild(svg);
      counter.appendChild(button);
    });
    row.append(info, counter);
    counters.appendChild(row);
  });
  container.appendChild(counters);
  const description = make("div", "travellers-widget__desc");
  const annotation = make("div", "travellers-widget__annotation");
  const text = make("span", "");
  text.append(
    document.createTextNode(
      locale === "ar"
        ? "التأمين عبر الإنترنت متاح للمسافرين الذين تقل أعمارهم عن "
        : "Online insurance is available for travelers under "
    )
  );
  const strong = make("strong", "");
  strong.textContent = locale === "ar" ? "70 سنة" : "70\u00a0years";
  text.append(
    strong,
    document.createTextNode(
      locale === "ar"
        ? " . لتأمين شخص أكبر سنا،"
        : " . To\u00a0insure someone older,"
    )
  );
  const link = make("span", "travellers-widget__link");
  link.textContent = locale === "ar" ? "تواصل معنا" : "contact us";
  link.tabIndex = 0;
  link.setAttribute("role", "button");
  link.setAttribute("data-qic-action", "callback");
  annotation.append(text, document.createTextNode("\u00a0"), link);
  if (mobile) {
    annotation.classList.add("travellers-widget__annotation_mobile");
    container.insertBefore(annotation, counters);
  } else {
    description.appendChild(annotation);
    container.appendChild(description);
  }
  const apply = make(
    "button",
    "ds-base-button ds-base-button--medium ds-base-button--primary text-medium travellers-widget__button"
  ) as HTMLButtonElement;
  apply.type = "button";
  apply.setAttribute("data-v-94fa2a1c", "");
  apply.setAttribute("data-local-travel-mobile", "");
  apply.setAttribute("data-local-travel-travelers-close", "");
  const applyContent = make("div", "ds-base-button__content", "94fa2a1c");
  const applyLabel = make("span", "ds-base-button__content-inner", "94fa2a1c");
  applyLabel.textContent = locale === "ar" ? "حفظ" : "Save";
  applyContent.appendChild(applyLabel);
  apply.appendChild(applyContent);
  container.appendChild(apply);
  // Self-contained close for the portaled mobile sheet (iOS-safe).
  const closeTravelersSheet = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    popup.dispatchEvent(
      new CustomEvent("qic-travel-travelers-close", { bubbles: true })
    );
    if (popup.isConnected) popup.remove();
  };
  apply.style.touchAction = "manipulation";
  apply.style.marginBottom = "calc(env(safe-area-inset-bottom, 0px) + 30px)";
  apply.addEventListener("pointerdown", closeTravelersSheet);
  apply.addEventListener("touchstart", closeTravelersSheet, { passive: false });
  apply.addEventListener("click", closeTravelersSheet);
  popup.appendChild(container);
  return popup;
}

export function syncTravelersPopup(
  popup: HTMLElement,
  party: TravelParty
): void {
  const total = party.adults + party.children;
  popup
    .querySelectorAll<HTMLElement>("[data-local-travel-party-count]")
    .forEach(amount => {
      const group = amount.dataset.localTravelPartyCount as keyof TravelParty;
      amount.textContent = String(party[group]);
    });
  popup
    .querySelectorAll<HTMLButtonElement>("[data-local-travel-party-group]")
    .forEach(button => {
      const group = button.dataset.localTravelPartyGroup as keyof TravelParty;
      button.disabled =
        button.dataset.localTravelPartyDelta === "1"
          ? total >= MAX_TRAVELERS
          : party[group] <= (group === "adults" ? 1 : 0);
      button
        .querySelector("path")
        ?.setAttribute("fill", button.disabled ? "#A2A5B2" : "#1C1C1C");
    });
}
