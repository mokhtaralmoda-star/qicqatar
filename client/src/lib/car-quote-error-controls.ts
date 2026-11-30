type Context = { locale: "ar" | "en"; onNotice?: (text: string) => void };
const installed = new WeakMap<HTMLElement, () => void>();
const notice = {
  ar: "هذه حالة خطأ مرصودة للعرض فقط. لا تعيد النسخة طلب التسعير ولا تفتح تفاصيل طلبك أو تجري اتصالاً؛ إعادة المحاولة تكون داخل QIC بنفسك.",
  en: "This is an observed error display only. This preview does not retry pricing, reveal request details or contact the provider; retry directly in QIC yourself.",
};

/** Owns the observed error buttons only; never reads values or invokes a service. */
export function installCarQuoteErrorControls(
  root: HTMLElement,
  context: Context
): () => void {
  installed.get(root)?.();
  const main = root.matches('main[data-local-quote-error="true"]')
    ? root
    : root.querySelector<HTMLElement>('main[data-local-quote-error="true"]');
  if (!main) return () => {};
  const handle = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const action = target.closest(
      ".something-wrong__reload-btn,.something-wrong__error-btn,.whatsapp-btn,.hotline-btn,.whatsapp-link,.hotline-link,.footer-widget__help-popup__btn"
    );
    if (!action || !main.contains(action)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    context.onNotice?.(notice[context.locale]);
  };
  main.addEventListener("click", handle, true);
  const cleanup = () => {
    main.removeEventListener("click", handle, true);
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
