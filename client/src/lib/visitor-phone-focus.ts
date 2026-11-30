const installedByInput = new WeakMap<HTMLInputElement, () => void>();

/**
 * Mirror the source BaseInput wrapper behavior for the visitor phone only.
 * The country selector owns its clicks; the literal dial-code prefix must not
 * become an insertion point, even after the browser places the native caret.
 */
export function installVisitorPhoneFocus(
  input: HTMLInputElement,
  wrapper: Element | null,
  getEditableStart: () => number = () => 0
): () => void {
  installedByInput.get(input)?.();
  if (!wrapper) return () => {};

  const countrySelector =
    wrapper.querySelector<HTMLElement>(".ds-country-select");
  let cleaned = false;

  const canEdit = () => !input.disabled && !input.readOnly;
  const editableStart = () =>
    Math.min(input.value.length, Math.max(0, getEditableStart()));
  const clampCaret = () => {
    if (!canEdit()) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    // Keep selections intact, including Select All and a selected middle slot.
    if (start === null || end === null || start !== end) return;
    const prefix = editableStart();
    if (start < prefix) input.setSelectionRange(prefix, prefix);
  };

  const onClick = (event: Event) => {
    const target = event.target;
    if (
      !canEdit() ||
      (countrySelector &&
        target !== null &&
        countrySelector.contains(target as Node))
    )
      return;
    if (target !== input) input.focus({ preventScroll: true });
    // Native pointer caret placement happens before click, after focus.
    clampCaret();
  };

  const onBeforeInput = () => {
    if (!canEdit()) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    if (start === null || end === null) return;
    // A full replacement may contain national digits or the complete +prefix.
    // The existing formatter owns that normalization; do not prepend it twice.
    if (start === 0 && end === input.value.length && start !== end) return;
    const prefix = editableStart();
    if (start < prefix)
      input.setSelectionRange(
        prefix,
        Math.max(prefix, end),
        input.selectionDirection ?? "none"
      );
  };

  wrapper.addEventListener("click", onClick);
  input.addEventListener("focus", clampCaret);
  input.addEventListener("select", clampCaret);
  input.addEventListener("beforeinput", onBeforeInput);

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    wrapper.removeEventListener("click", onClick);
    input.removeEventListener("focus", clampCaret);
    input.removeEventListener("select", clampCaret);
    input.removeEventListener("beforeinput", onBeforeInput);
    if (installedByInput.get(input) === cleanup) installedByInput.delete(input);
  };

  installedByInput.set(input, cleanup);
  return cleanup;
}
