const ITEM = ".guest-details-form__country-item";

// The checkout markup's list items lack data-cc, which the phone picker in index.html requires before it applies a selection.
export function installCheckoutPhoneCodes() {
  const w = window as unknown as { __qicPhonePick?: () => void };
  if (!w.__qicPhonePick) w.__qicPhonePick = () => {};
  window.addEventListener(
    "click",
    (e) => {
      const t = e.target as Element | null;
      const item = t?.closest?.(ITEM);
      if (!item || item.hasAttribute("data-cc")) return;
      const cc = (item.querySelector("img")?.getAttribute("src") || "").match(/w40\/([a-z]{2})\./)?.[1];
      if (cc) item.setAttribute("data-cc", cc);
    },
    true,
  );
}
