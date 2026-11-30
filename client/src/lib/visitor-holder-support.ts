import arMarkup from "./original-flows/visitors/ar-holder-support.html?raw";
import enMarkup from "./original-flows/visitors/en-holder-support.html?raw";

/** Public support UI only; opening it never calls the original contact service. */
export function installVisitorHolderSupport(
  main: HTMLElement,
  locale: "ar" | "en",
  onNotice: (text: string) => void
): () => void {
  const trigger = main.querySelector<HTMLElement>(
    "[data-local-visitor-holder-help]"
  );
  if (!trigger) return () => {};
  let dialog: HTMLElement | null = null;
  let previousOverflow = "";
  const document = main.ownerDocument;
  const close = () => {
    if (!dialog) return;
    dialog.remove();
    dialog = null;
    document.body.style.overflow = previousOverflow;
    trigger.focus({ preventScroll: true });
  };
  const open = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (dialog) return;
    const holder = document.createElement("div");
    holder.innerHTML = locale === "ar" ? arMarkup : enMarkup;
    dialog = holder.firstElementChild as HTMLElement | null;
    if (!dialog) return;
    dialog.dataset.localVisitorHolderSupport = "";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute(
      "aria-label",
      locale === "ar" ? "تواصل معنا" : "Get in touch"
    );
    dialog.tabIndex = -1;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.append(dialog);
    dialog.focus({ preventScroll: true });
  };
  const click = (event: MouseEvent) => {
    if (!dialog || !(event.target instanceof Element)) return;
    if (event.target.closest("[data-local-support-action]")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      onNotice(
        locale === "ar"
          ? "هذه نافذة مساعدة محلية؛ لم تُرسل رسالة أو يُفتح اتصال بخدمة التأمين."
          : "Local support preview; no message or insurance-service connection was opened."
      );
      return;
    }
    if (
      dialog.contains(event.target) &&
      event.target.closest(
        ".ds-modal__backdrop, [data-local-support-close], .ds-modal__close-btn"
      )
    ) {
      event.preventDefault();
      close();
    }
  };
  const keydown = (event: KeyboardEvent) => {
    if (!dialog) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    } else if (event.key === "Tab") {
      const elements = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          "button:not([disabled]), a[href], [tabindex='0']"
        )
      );
      if (!elements.length) {
        event.preventDefault();
        return;
      }
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || document.activeElement === dialog)
      ) {
        event.preventDefault();
        first.focus();
      }
    }
  };
  trigger.addEventListener("click", open, true);
  document.addEventListener("click", click, true);
  document.addEventListener("keydown", keydown, true);
  return () => {
    close();
    trigger.removeEventListener("click", open, true);
    document.removeEventListener("click", click, true);
    document.removeEventListener("keydown", keydown, true);
  };
}
