export type VisitorLocale = "ar" | "en";
export type VisitorCoverageCleanup = () => void;
const templates = import.meta.glob<string>(
  "./source-ui/visitors-native-*.html",
  { eager: true, query: "?raw", import: "default" }
);
const installedRoots = new WeakMap<HTMLElement, VisitorCoverageCleanup>();

type ModalListeners = {
  source: HTMLElement;
  onClick: (event: Event) => void;
  onKeydown: (event: KeyboardEvent) => void;
};

type OverflowSnapshot = {
  value: string;
  priority: string;
};

/** Bind the two exact public coverage dialogs, with the native localized shells. */
export function installVisitorCoverageControls(
  root: HTMLElement,
  locale: VisitorLocale
): VisitorCoverageCleanup {
  installedRoots.get(root)?.();
  const main = root.matches('main[data-product-id="visitors"]')
    ? root
    : root.querySelector<HTMLElement>('main[data-product-id="visitors"]');
  if (!main) return () => {};
  const triggers = Array.from(
    main.querySelectorAll<HTMLButtonElement>(".visitors-covers-card__button")
  ).slice(0, 2);
  let opened: HTMLElement | null = null;
  let trigger: HTMLElement | null = null;
  let modalListeners: ModalListeners | null = null;
  let overflowSnapshot: OverflowSnapshot | null = null;

  const detachModalListeners = () => {
    if (!modalListeners) return;
    modalListeners.source.removeEventListener(
      "click",
      modalListeners.onClick,
      true
    );
    modalListeners.source.removeEventListener(
      "keydown",
      modalListeners.onKeydown
    );
    modalListeners = null;
  };

  const restoreOverflow = () => {
    if (!overflowSnapshot) return;
    document.body.style.setProperty(
      "overflow",
      overflowSnapshot.value,
      overflowSnapshot.priority
    );
    overflowSnapshot = null;
  };

  const close = (expectedSource?: HTMLElement) => {
    if (expectedSource && expectedSource !== opened) return;
    const current = opened;
    if (current) {
      detachModalListeners();
      current.remove();
      opened = null;
    }
    restoreOverflow();
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    trigger = null;
  };

  const listeners = triggers.map((button, index) => {
    const kind = index === 0 ? "health" : "belongings";
    const dialogId = `visitors-${locale}-${kind}-modal`;
    button.type = "button";
    button.dataset.localAction = "visitor-coverage";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", dialogId);
    const open = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      close();
      const markup =
        templates[`./source-ui/visitors-native-${kind}-${locale}.html`];
      if (!markup) return;
      const holder = document.createElement("div");
      holder.innerHTML = markup;
      holder
        .querySelectorAll("script,iframe,object,embed,form")
        .forEach(node => node.remove());
      const source = holder.firstElementChild as HTMLElement | null;
      if (!source) return;
      opened = source;
      trigger = button;
      source.dataset.localVisitorModal = "";
      source.dir = locale === "ar" ? "rtl" : "ltr";
      source.lang = locale;
      const dialog =
        source.querySelector<HTMLElement>(".ds-modal__root") ?? source;
      dialog.id = dialogId;
      dialog.tabIndex = -1;
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      const title = source.querySelector<HTMLElement>(".modal-content__title");
      if (title) {
        title.id = `visitors-${locale}-${kind}-title`;
        dialog.setAttribute("aria-labelledby", title.id);
      }
      const onClick = (event: Event) => {
        if (source !== opened) return;
        const target = event.target;
        if (
          target instanceof Element &&
          target.closest(
            ".ds-modal__backdrop,.ds-modal__close-btn,.ds-modal__footer-close"
          )
        ) {
          event.preventDefault();
          event.stopPropagation();
          close(source);
        }
      };
      const onKeydown = (event: KeyboardEvent) => {
        if (source !== opened) return;
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close(source);
          return;
        }
        if (event.key !== "Tab") return;
        const fields = Array.from(
          source.querySelectorAll<HTMLElement>(
            'a[href],button:not([disabled]),[tabindex="0"]'
          )
        ).filter(node => node.getClientRects().length);
        if (!fields.length) {
          event.preventDefault();
          return;
        }
        if (
          event.shiftKey &&
          (document.activeElement === fields[0] ||
            document.activeElement === dialog)
        ) {
          event.preventDefault();
          fields.at(-1)?.focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === fields.at(-1)
        ) {
          event.preventDefault();
          fields[0].focus();
        }
      };
      modalListeners = { source, onClick, onKeydown };
      source.addEventListener("click", onClick, true);
      source.addEventListener("keydown", onKeydown);
      overflowSnapshot = {
        value: document.body.style.getPropertyValue("overflow"),
        priority: document.body.style.getPropertyPriority("overflow"),
      };
      document.body.style.setProperty("overflow", "hidden");
      main.append(source);
      dialog.focus({ preventScroll: true });
    };
    button.addEventListener("click", open);
    return { button, open };
  });
  const cleanup = () => {
    close();
    listeners.forEach(({ button, open }) =>
      button.removeEventListener("click", open)
    );
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
