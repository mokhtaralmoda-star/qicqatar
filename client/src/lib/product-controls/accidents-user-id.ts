import type { AccidentsControlContext, AccidentsLocale } from "./accidents";
import { installAccidentsIdDateControls } from "./accidents-id-date";
import { accidentsStartDatePath } from "./accidents-startdate";
import {
  getAccidentsFlowChoice,
  saveAccidentsQid,
} from "./accidents-flow-session";
import "./accidents-user-id-document.css";

// Public UserIdForm 4446.3a567deb.js: eleven numeric mask positions,
// required, /^[23]/ and min/max length11. This is syntax, not identity verification.
export function accidentsQidMask(value: string): string {
  return value.replace(/[^0-9]/g, "").slice(0, 11);
}
export function accidentsQidValid(value: string): boolean {
  return /^[23][0-9]{10}$/.test(value);
}
export function accidentsNationalityIdPath(locale: AccidentsLocale): string {
  return `/${locale}/personal-accident-insurance/user-id`;
}
export function accidentsIdMembersPath(locale: AccidentsLocale): string {
  return `/${locale}/personal-accident-insurance/members`;
}
const fieldCopy = {
  ar: { required: "املأ الحقل", invalid: "صيغة غير صالحة" },
  en: { required: "Fill in the field", invalid: "Invalid format" },
};

export function installAccidentsUserIdControls(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const form = root.querySelector<HTMLFormElement>(
    ".pab-user-id form.boxForm_step4"
  );
  const qid = form?.querySelector<HTMLInputElement>("[data-accidents-qid]");
  const expiry = form?.querySelector<HTMLInputElement>(
    "[data-accidents-id-expiry]"
  );
  if (!form || !qid || !expiry) return () => {};
  const initialMarkup = form.innerHTML;
  const document = root.ownerDocument;
  const qidContainer = qid.closest<HTMLElement>(".placeholder-container")!;
  const clearWrap = qidContainer.querySelector<HTMLElement>(":scope > div")!;
  const helpTemplate = root.querySelector<HTMLTemplateElement>(
    "template[data-accidents-id-help]"
  );
  let focused = false;
  let disposed = false;
  let popup: HTMLElement | null = null;
  let previousFocus: HTMLElement | null = null;
  let bodyLock: {
    overflow: string;
    priority: string;
    hadClass: boolean;
  } | null = null;

  const setError = (field: HTMLInputElement, text: string | null) => {
    const container = field.closest<HTMLElement>(".placeholder-container")!;
    container.classList.toggle("error", text !== null);
    field.setAttribute("aria-invalid", String(text !== null));
    let message = container.querySelector<HTMLElement>(
      ":scope > .error-input-message"
    );
    if (text !== null) {
      if (!message) {
        message = document.createElement("div");
        message.className = "error-input-message";
        message.setAttribute("data-v-17812b4f", "");
        message.setAttribute("role", "alert");
        container.append(message);
      }
      message.textContent = ` ${text} `;
    } else message?.remove();
  };
  const validateQid = () => {
    const valid = accidentsQidValid(qid.value);
    setError(
      qid,
      valid
        ? null
        : qid.value
          ? fieldCopy[context.locale].invalid
          : fieldCopy[context.locale].required
    );
    return valid;
  };
  const renderQid = () => {
    qid.classList.toggle("acceptInp", accidentsQidValid(qid.value));
    qid.placeholder = focused ? "_".repeat(11) : " ";
    const clear = clearWrap.querySelector<HTMLButtonElement>(".clearInput");
    if (focused && qid.value) {
      if (!clear) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "clearInput bigClearInp";
        button.tabIndex = -1;
        button.setAttribute("aria-label", "Clear");
        button.dataset.localAction = "accidents-qid-clear";
        clearWrap.append(button);
      }
    } else clear?.remove();
  };
  const unlock = () => {
    if (!bodyLock) return;
    if (!bodyLock.hadClass) document.body.classList.remove("overflow-off");
    if (bodyLock.overflow)
      document.body.style.setProperty(
        "overflow",
        bodyLock.overflow,
        bodyLock.priority
      );
    else document.body.style.removeProperty("overflow");
    bodyLock = null;
  };
  const closeHelp = (restoreFocus = true) => {
    if (!popup) return;
    popup.remove();
    popup = null;
    unlock();
    if (restoreFocus && !disposed && previousFocus?.isConnected)
      previousFocus.focus({ preventScroll: true });
    previousFocus = null;
  };
  const openHelp = () => {
    if (disposed || popup || !helpTemplate) return;
    date.close();
    const fragment = helpTemplate.content.cloneNode(true) as DocumentFragment;
    popup = fragment.querySelector<HTMLElement>(".popup");
    if (!popup) return;
    previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    bodyLock = {
      overflow: document.body.style.overflow,
      priority: document.body.style.getPropertyPriority("overflow"),
      hadClass: document.body.classList.contains("overflow-off"),
    };
    root.append(fragment);
    document.body.classList.add("overflow-off");
    document.body.style.setProperty("overflow", "hidden");
    popup.setAttribute("role", "dialog");
    popup.setAttribute("aria-modal", "true");
    const title = popup.querySelector<HTMLElement>(".expiry-date__title");
    if (title) {
      title.id = "accidents-id-help-title";
      popup.setAttribute("aria-labelledby", title.id);
    }
    popup.querySelector<HTMLElement>(".close")?.focus({ preventScroll: true });
  };
  const date = installAccidentsIdDateControls(root, {
    locale: context.locale,
    onHelp: openHelp,
    onSelect: value => {
      if (!validateQid()) return false;
      setError(qid, null);
      setError(expiry, null);
      // No civil-ID lookup, QIC callback, loading state or source dispatch.
      return value === null || value instanceof Date;
    },
  });
  qid.disabled = false;
  qid.readOnly = false;
  qid.autocomplete = "off";
  qid.inputMode = "numeric";
  qid.value = "";
  qid.setAttribute("data-private", "true");
  qid.setAttribute("data-hj-suppress", "");
  form.noValidate = true;
  const advance = () => {
    closeHelp(false);
    date.close();
    const numberValid = validateQid();
    const selectedDate = date.getValue();
    setError(expiry, selectedDate ? null : fieldCopy[context.locale].required);
    if (!numberValid || !selectedDate) return;
    saveAccidentsQid(context.locale, qid.value, selectedDate);
    context.navigate(
      getAccidentsFlowChoice(context.locale) === "individual"
        ? accidentsStartDatePath(context.locale)
        : accidentsIdMembersPath(context.locale)
    );
  };
  const onInput = (event: Event) => {
    if (event.target !== qid) return;
    const raw = qid.value;
    const caret = qid.selectionStart ?? raw.length;
    const next = accidentsQidMask(raw);
    const nextCaret = Math.min(
      next.length,
      accidentsQidMask(raw.slice(0, caret)).length
    );
    qid.value = next;
    qid.setSelectionRange(nextCaret, nextCaret);
    setError(qid, null);
    renderQid();
  };
  const onFocus = (event: FocusEvent) => {
    if (event.target !== qid) return;
    focused = true;
    renderQid();
  };
  const onBlur = (event: FocusEvent) => {
    if (event.target !== qid) return;
    focused = false;
    renderQid();
  };
  const onMouseDown = (event: MouseEvent) => {
    if (event.target instanceof Node && clearWrap.contains(event.target))
      event.preventDefault();
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (
      popup?.contains(target) &&
      (target.closest('[data-local-action="accidents-id-help-close"]') ||
        !target.closest(".modalContent"))
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeHelp();
    } else if (
      target.closest('[data-local-action="accidents-qid-clear"]') &&
      qidContainer.contains(target)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      qid.value = "";
      setError(qid, null);
      renderQid();
    } else if (
      target.closest('[data-local-action="accidents-id-continue"]') &&
      form.contains(target)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      advance();
    }
  };
  const onSubmit = (event: SubmitEvent) => {
    if (event.target !== form) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    advance();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (popup) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeHelp();
      } else if (event.key === "Tab") {
        const items = Array.from(
          popup.querySelectorAll<HTMLElement>(
            ".close[tabindex], button:not([disabled])"
          )
        );
        const first = items[0],
          last = items[items.length - 1];
        if (
          first &&
          last &&
          ((event.shiftKey && document.activeElement === first) ||
            (!event.shiftKey && document.activeElement === last))
        ) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      } else if (
        event.target instanceof Element &&
        event.target.closest('[data-local-action="accidents-id-help-close"]') &&
        ["Enter", " "].includes(event.key)
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeHelp();
      }
    } else if (event.target === qid && event.key === "Enter") {
      event.preventDefault();
      event.stopImmediatePropagation();
      advance();
    }
  };
  renderQid();
  root.addEventListener("input", onInput, true);
  root.addEventListener("change", onInput, true);
  root.addEventListener("focusin", onFocus, true);
  root.addEventListener("focusout", onBlur, true);
  root.addEventListener("mousedown", onMouseDown, true);
  root.addEventListener("click", onClick, true);
  root.addEventListener("submit", onSubmit, true);
  root.addEventListener("keydown", onKeyDown, true);
  return () => {
    disposed = true;
    closeHelp(false);
    date.dispose();
    qid.value = "";
    root.removeEventListener("input", onInput, true);
    root.removeEventListener("change", onInput, true);
    root.removeEventListener("focusin", onFocus, true);
    root.removeEventListener("focusout", onBlur, true);
    root.removeEventListener("mousedown", onMouseDown, true);
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("submit", onSubmit, true);
    root.removeEventListener("keydown", onKeyDown, true);
    form.innerHTML = initialMarkup;
  };
}
