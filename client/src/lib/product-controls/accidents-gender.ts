import type { AccidentsControlContext, AccidentsLocale } from "./accidents";
import { saveAccidentsGender } from "./accidents-flow-session";

// Public UserGender 5504.01227661.js: native chip DOM order and payload codes.
// Open only the captured local nationality page. Never simulate the QIC loader,
// dispatch its store action, carry a gender/DOB/name or persist a local choice.
export const ACCIDENTS_GENDER_CHOICES = [
  { code: "1", ar: "ذكر", en: "Male" },
  { code: "2", ar: "أنثى", en: "Female" },
] as const;
export type AccidentsGenderChoice =
  (typeof ACCIDENTS_GENDER_CHOICES)[number]["code"];
export function isAccidentsGenderChoice(
  value: string | undefined
): value is AccidentsGenderChoice {
  return value === "1" || value === "2";
}

export function accidentsGenderNationalityPath(
  locale: AccidentsLocale
): string {
  return `/${locale}/personal-accident-insurance/user-nationality`;
}

export function installAccidentsGenderControls(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const row = root.querySelector<HTMLElement>(
    ".pab-user-gender .boxForm .col-2-bg"
  );
  if (!row) return () => {};
  const chips = Array.from(row.querySelectorAll<HTMLElement>(".chip")).slice(
    0,
    2
  );
  if (chips.length !== 2) return () => {};
  const attributes = [
    "role",
    "tabindex",
    "aria-pressed",
    "data-accidents-gender",
    "data-private",
    "data-hj-suppress",
  ];
  const snapshots = chips.map(
    chip => new Map(attributes.map(name => [name, chip.getAttribute(name)]))
  );
  chips.forEach((chip, index) => {
    chip.dataset.accidentsGender = ACCIDENTS_GENDER_CHOICES[index].code;
    chip.setAttribute("role", "button");
    chip.tabIndex = 0;
    chip.setAttribute("aria-pressed", "false");
    chip.setAttribute("data-private", "true");
    chip.setAttribute("data-hj-suppress", "");
  });
  const choose = (chip: HTMLElement) => {
    if (
      !chips.includes(chip) ||
      !isAccidentsGenderChoice(chip.dataset.accidentsGender)
    )
      return;
    // Nonvisual DOM-only local feedback; the source immediately submits/navigates
    // and has no captured persistent selected-chip class to invent here.
    chips.forEach(item =>
      item.setAttribute("aria-pressed", String(item === chip))
    );
    saveAccidentsGender(context.locale, chip.dataset.accidentsGender);
    context.navigate(accidentsGenderNationalityPath(context.locale));
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const chip = target.closest<HTMLElement>("[data-accidents-gender]");
    if (!chip || !row.contains(chip)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    choose(chip);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const chip = target.closest<HTMLElement>("[data-accidents-gender]");
    if (!chip || !row.contains(chip)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    choose(chip);
  };
  root.addEventListener("click", onClick, true);
  root.addEventListener("keydown", onKeyDown, true);
  return () => {
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("keydown", onKeyDown, true);
    chips.forEach((chip, index) => {
      snapshots[index].forEach((value, name) => {
        if (value === null) chip.removeAttribute(name);
        else chip.setAttribute(name, value);
      });
    });
  };
}
