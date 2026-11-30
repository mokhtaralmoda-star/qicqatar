import type { Locale } from "./local-pages";

// FileUpload's public default formats and exact byte limit. No document service is used.
export const PERSONAL_UPLOAD_MAX_BYTES = 15 * 1024 * 1024;
export const PERSONAL_UPLOAD_ACCEPT =
  ".jpg,.jpeg,.png,.heic,image/jpg,image/jpeg,image/png,image/heic";
const extensions = new Set(["jpg", "jpeg", "png", "heic"]);
const mimeTypes = new Set([
  "image/jpg",
  "image/jpeg",
  "image/png",
  "image/heic",
]);

export type PersonalUploadMetadata = Pick<File, "name" | "size" | "type">;
export type PersonalUploadError = "multiple" | "format" | "size" | "empty";

/** Metadata validation only, matching the source's MIME-or-extension format rule. */
export function selectPersonalUpload<T extends PersonalUploadMetadata>(
  current: T | null,
  incoming: readonly T[]
): { file: T | null; error: PersonalUploadError | null } {
  if (!incoming.length) return { file: current, error: null };
  if (incoming.length !== 1) return { file: current, error: "multiple" };
  const file = incoming[0]!;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!mimeTypes.has(file.type.toLowerCase()) && !extensions.has(extension))
    return { file: current, error: "format" };
  if (!Number.isFinite(file.size) || file.size <= 0)
    return { file: current, error: "empty" };
  if (file.size > PERSONAL_UPLOAD_MAX_BYTES)
    return { file: current, error: "size" };
  return { file, error: null };
}

export function personalUploadSizeLabel(bytes: number, locale: Locale): string {
  const unit = bytes >= 1024 * 1024 ? "MB" : bytes >= 1024 ? "KB" : "B";
  const amount =
    unit === "MB"
      ? bytes / (1024 * 1024)
      : unit === "KB"
        ? bytes / 1024
        : bytes;
  const label =
    locale === "ar"
      ? { MB: "ميغابايت", KB: "كيلوبايت", B: "بايت" }[unit]
      : unit;
  return `${new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(amount)} ${label}`;
}

const copy = {
  ar: {
    local: "اختيار محلي فقط — لم يُرسل الملف",
    removed: "تم حذف الملف المختار محلياً.",
    errors: {
      multiple: "اختر ملفاً واحداً فقط لكل جانب.",
      format: "اختر صورة بصيغة JPEG أو JPG أو PNG أو HEIC.",
      size: "حجم الملف أكبر من الحد المسموح؛ اختر ملفاً بحجم15 ميغابايت أو أقل.",
      empty: "هذا الملف فارغ؛ اختر صورة غير فارغة.",
    },
  },
  en: {
    local: "Selected locally only — file not sent",
    removed: "The locally selected file was removed.",
    errors: {
      multiple: "Choose one file only for each side.",
      format: "Choose a JPEG, JPG, PNG, or HEIC image.",
      size: "The file is too large; choose a file of 15 MB or less.",
      empty: "This file is empty; choose a non-empty image.",
    },
  },
} as const;

const installed = new WeakMap<HTMLElement, () => void>();
const personalScope =
  'main[data-product-id="life-classic-flow-personal-details"]';

/** Files remain in this controller's page-scoped memory; only metadata is displayed. */
export function installLifeClassicPersonalFilePicker(
  root: HTMLElement,
  locale: Locale
): () => void {
  installed.get(root)?.();
  const scope = root.matches(personalScope)
    ? root
    : root.querySelector<HTMLElement>(personalScope);
  if (!scope) return () => {};
  const text = copy[locale];
  const states = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-personal-upload]")
  ).flatMap(container => {
    const side = container.dataset.localPersonalUpload;
    if (side !== "front" && side !== "back") return [];
    const input = container.querySelector<HTMLInputElement>(
      "[data-local-personal-upload-input]"
    );
    const opener = container.querySelector<HTMLButtonElement>(
      "[data-local-personal-upload-slot]"
    );
    const name = container.querySelector<HTMLElement>(
      "[data-local-personal-upload-name]"
    );
    const size = container.querySelector<HTMLElement>(
      "[data-local-personal-upload-size]"
    );
    const empty = container.querySelector<HTMLElement>(
      "[data-local-personal-upload-empty]"
    );
    const hint = container.querySelector<HTMLElement>(
      "[data-local-personal-upload-hint]"
    );
    const replace = container.querySelector<HTMLElement>(
      "[data-local-personal-upload-replace]"
    );
    const remove = container.querySelector<HTMLButtonElement>(
      "[data-local-personal-upload-remove]"
    );
    const error = container.querySelector<HTMLElement>(
      "[data-local-personal-upload-error]"
    );
    const status = container.querySelector<HTMLElement>(
      "[data-local-personal-upload-status]"
    );
    if (
      !input ||
      !opener ||
      !name ||
      !size ||
      !empty ||
      !hint ||
      !replace ||
      !remove ||
      !error ||
      !status
    )
      return [];
    const disabled = input.disabled;
    input.disabled = false;
    input.multiple = false;
    input.accept = PERSONAL_UPLOAD_ACCEPT;
    const state = {
      container,
      input,
      opener,
      name,
      size,
      empty,
      hint,
      replace,
      remove,
      error,
      status,
      disabled,
      file: null as File | null,
    };
    return [state];
  });
  type State = (typeof states)[number];
  const stateFor = (target: EventTarget | null) => {
    if (!(target instanceof Element) || !scope.contains(target))
      return undefined;
    const container = target.closest<HTMLElement>(
      "[data-local-personal-upload]"
    );
    return states.find(state => state.container === container);
  };
  const render = (state: State, error: PersonalUploadError | null = null) => {
    const file = state.file;
    state.name.textContent = file?.name ?? "";
    state.size.textContent = file
      ? `${personalUploadSizeLabel(file.size, locale)} · ${text.local}`
      : "";
    for (const element of [state.name, state.size, state.replace, state.remove])
      element.hidden = !file;
    state.empty.hidden = Boolean(file);
    state.hint.hidden = Boolean(file);
    state.opener.classList.toggle(
      "ds-file-uploader--local-selected",
      Boolean(file)
    );
    state.error.textContent = error ? text.errors[error] : "";
    state.error.hidden = !error;
    if (error) {
      state.opener.setAttribute("aria-invalid", "true");
      state.opener.setAttribute("aria-errormessage", state.error.id);
    } else {
      state.opener.removeAttribute("aria-invalid");
      state.opener.removeAttribute("aria-errormessage");
    }
  };
  const accept = (state: State, files: readonly File[]) => {
    if (!files.length) return; // Cancellation leaves the previous selection unchanged.
    const result = selectPersonalUpload(state.file, files);
    state.file = result.file;
    if (result.error) state.input.value = "";
    render(state, result.error);
    state.status.textContent = result.error ? "" : text.local;
  };
  const click = (event: MouseEvent) => {
    const state = stateFor(event.target);
    if (!state || !(event.target instanceof Element)) return;
    if (event.target.closest("[data-local-personal-upload-remove]")) {
      event.preventDefault();
      event.stopPropagation();
      state.file = null;
      state.input.value = "";
      render(state);
      state.status.textContent = text.removed;
      state.opener.focus();
    } else if (event.target.closest("[data-local-personal-upload-slot]")) {
      event.preventDefault();
      event.stopPropagation();
      state.input.click();
    }
  };
  const change = (event: Event) => {
    const state = stateFor(event.target);
    if (state && event.target === state.input)
      accept(state, Array.from(state.input.files ?? []));
  };
  const drag = (event: DragEvent) => {
    const state = stateFor(event.target);
    if (!state) return;
    if (event.type === "dragleave") {
      if (
        !(event.relatedTarget instanceof Node) ||
        !state.container.contains(event.relatedTarget)
      )
        state.opener.classList.remove("ds-file-uploader--drag-over");
      return;
    }
    const transfer = event.dataTransfer;
    if (
      !transfer ||
      (!Array.from(transfer.types).includes("Files") && !transfer.files.length)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    if (event.type === "drop") {
      state.opener.classList.remove("ds-file-uploader--drag-over");
      const files = Array.from(transfer.files);
      const result = selectPersonalUpload(state.file, files);
      if (files.length && !result.error) state.input.value = "";
      accept(state, files);
    } else {
      state.opener.classList.add("ds-file-uploader--drag-over");
      transfer.dropEffect = "copy";
    }
  };
  states.forEach(state => render(state));
  scope.addEventListener("click", click, true);
  scope.addEventListener("change", change, true);
  scope.addEventListener("dragover", drag, true);
  scope.addEventListener("dragleave", drag, true);
  scope.addEventListener("drop", drag, true);
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    scope.removeEventListener("click", click, true);
    scope.removeEventListener("change", change, true);
    scope.removeEventListener("dragover", drag, true);
    scope.removeEventListener("dragleave", drag, true);
    scope.removeEventListener("drop", drag, true);
    states.forEach(state => {
      state.file = null;
      state.input.value = "";
      state.input.disabled = state.disabled;
      state.opener.classList.remove("ds-file-uploader--drag-over");
      state.status.textContent = "";
      render(state);
    });
    states.length = 0;
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
