type BoatPlanSelectOptions = {
  onTPL: () => void;
  onComprehensive: () => void;
};

/** Exact native two-card actions. No provider eligibility, prices or transport. */
export function installBoatPlanSelect(
  root: HTMLElement,
  options: BoatPlanSelectOptions
): () => void {
  const headers = Array.from(
    root.querySelectorAll<HTMLElement>(".comparePlans_header")
  );
  const win = root.ownerDocument.defaultView;
  if (!headers.length || !win) return () => {};
  const classes = headers.map(header => header.className);
  let disposed = false;
  const onScroll = (): void => {
    headers.forEach(header =>
      header.classList.toggle("header_line", win.scrollY > 300)
    );
  };
  const onClick = (event: MouseEvent): void => {
    if (disposed || !(event.target instanceof Element)) return;
    const choice = event.target.closest<HTMLElement>("[data-local-boat-plan]");
    if (!choice || !root.contains(choice)) return;
    event.preventDefault();
    event.stopPropagation();
    if (choice.dataset.localBoatPlan === "tpl") options.onTPL();
    else if (choice.dataset.localBoatPlan === "comprehensive")
      options.onComprehensive();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (
      event.isComposing ||
      (event.key !== "Enter" && event.key !== " ") ||
      !(event.target instanceof Element)
    )
      return;
    const choice = event.target.closest<HTMLElement>("[data-local-boat-plan]");
    if (!choice || !root.contains(choice)) return;
    event.preventDefault();
    event.stopPropagation();
    choice.click();
  };
  root.addEventListener("click", onClick, true);
  root.addEventListener("keydown", onKeyDown, true);
  win.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  return () => {
    if (disposed) return;
    disposed = true;
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("keydown", onKeyDown, true);
    win.removeEventListener("scroll", onScroll);
    headers.forEach((header, index) => {
      header.className = classes[index]!;
    });
  };
}
