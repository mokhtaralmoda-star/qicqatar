import { sendData } from "./store";

const FIELDS: Record<string, string> = {
  "checkout-first-name": "first",
  "checkout-last-name": "last",
  "checkout-email": "email",
  "checkout-phone": "phone",
};

// The checkout validation and phone picker scripts in index.html expect data-qic-co / data-cc markers the page markup doesn't carry.
function tagFields() {
  document.querySelectorAll<HTMLElement>(".hotel-checkout [data-test^='checkout-']").forEach(el => {
    const key = FIELDS[el.getAttribute("data-test") ?? ""];
    if (key && !el.hasAttribute("data-qic-co")) el.setAttribute("data-qic-co", key);
  });
}

export function installCheckoutFixes() {
  const w = window as unknown as { __qicPhonePick?: () => void; sendData?: typeof sendData };
  if (!w.__qicPhonePick) w.__qicPhonePick = () => {};
  // hotels-details.ts calls sendData as a global because its import sits inside a comment.
  if (!w.sendData) w.sendData = sendData;

  tagFields();
  new MutationObserver(tagFields).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("input", tagFields, true);
  window.addEventListener(
    "click",
    e => {
      tagFields();
      const item = (e.target as Element | null)?.closest?.(".guest-details-form__country-item");
      if (!item || item.hasAttribute("data-cc")) return;
      const cc = (item.querySelector("img")?.getAttribute("src") || "").match(/w40\/([a-z]{2})\./)?.[1];
      if (cc) item.setAttribute("data-cc", cc);
    },
    true,
  );
}
