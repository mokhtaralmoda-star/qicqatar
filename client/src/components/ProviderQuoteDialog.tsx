import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "@/lib/local-pages";
import "./provider-quote-dialog.css";

export function providerCarInsuranceUrl(locale: Locale): string {
  return locale === "ar"
    ? "https://qic.online/ar/car-insurance"
    : "https://qic.online/en/car-insurance";
}

const COPY = {
  ar: {
    launch: "نموذج QIC المباشر",
    title: "نموذج التأمين لدى QIC",
    close: "إغلاق النموذج والعودة للنسخة المحلية",
    source: "المصدر المباشر: qic.online",
    disclosure:
      "هذه صفحة QIC الأصلية داخل إطار، وليست خدمة تسعير خاصة بموقعنا. ستدخل بياناتك لدى QIC مباشرة؛ لا نقرأ حقول الإطار أو نتائجه ولا ننقل إليه بياناتك المكتوبة محلياً، وقد تحتاج لإدخالها مجدداً.",
    start: "عرض نموذج QIC الأصلي",
    loading: "تحميل صفحة المزود…",
    iframe: "نموذج تأمين السيارة على موقع QIC الأصلي",
    external: "فتح QIC في نافذة مستقلة",
    fallback:
      "إذا لم يظهر النموذج أو تعذر التحقق بالهاتف داخل الإطار، افتح QIC في نافذة مستقلة. التحقق والعروض والإصدار تخضع للمصدر ولم نتحقق من عملها داخل الإطار بعد.",
  },
  en: {
    launch: "Live QIC form",
    title: "Insurance form at QIC",
    close: "Close form and return to the local preview",
    source: "Direct source: qic.online",
    disclosure:
      "This is QIC’s original page in a frame, not our own pricing service. You enter your information directly at QIC. We do not read the frame’s fields or results, or transfer your locally entered data to it. You may need to enter it again.",
    start: "Show the original QIC form",
    loading: "Loading the provider page…",
    iframe: "Car insurance form on QIC’s original website",
    external: "Open QIC in a separate window",
    fallback:
      "If the form does not appear or phone verification fails inside the frame, open QIC in a separate window. Verification, offers and issuance depend on the provider and have not yet been verified inside this frame.",
  },
} as const;

type ContentProps = {
  locale: Locale;
  active: boolean;
  loading?: boolean;
  onStart: () => void;
  onLoad?: () => void;
};

export function ProviderQuoteContent({
  locale,
  active,
  loading,
  onStart,
  onLoad,
}: ContentProps) {
  const copy = COPY[locale];
  return (
    <>
      <p className="qic-provider-quote__disclosure">{copy.disclosure}</p>
      <div
        className="qic-provider-quote__viewport"
        aria-busy={active && loading}
      >
        {active ? (
          <>
            {loading ? (
              <p className="qic-provider-quote__loading" role="status">
                {copy.loading}
              </p>
            ) : null}
            <iframe
              className="qic-provider-quote__frame"
              title={copy.iframe}
              src={providerCarInsuranceUrl(locale)}
              referrerPolicy="no-referrer"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-top-navigation-by-user-activation"
              onLoad={onLoad}
            />
          </>
        ) : (
          <div className="qic-provider-quote__consent">
            <p dir="ltr">https://qic.online</p>
            <button
              className="qic-provider-quote__button"
              type="button"
              onClick={onStart}
              data-provider-quote-start
            >
              {copy.start}
            </button>
          </div>
        )}
      </div>
      <footer className="qic-provider-quote__footer">
        <p>{copy.fallback}</p>
        <a
          href={providerCarInsuranceUrl(locale)}
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="no-referrer"
        >
          {copy.external}
        </a>
      </footer>
    </>
  );
}

function ProviderQuoteDialog({
  locale,
  onClose,
}: {
  locale: Locale;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const copy = COPY[locale];

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      className="qic-provider-quote"
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-labelledby="qic-provider-quote-title"
      aria-describedby="qic-provider-quote-source"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="qic-provider-quote__header">
        <div>
          <h2 id="qic-provider-quote-title">{copy.title}</h2>
          <p id="qic-provider-quote-source">{copy.source}</p>
        </div>
        <button
          className="qic-provider-quote__close"
          type="button"
          aria-label={copy.close}
          onClick={onClose}
          autoFocus
        >
          ×
        </button>
      </header>
      <ProviderQuoteContent
        locale={locale}
        active={active}
        loading={loading}
        onStart={() => {
          setLoading(true);
          setActive(true);
        }}
        onLoad={() => setLoading(false)}
      />
    </dialog>,
    document.body
  );
}

export default function ProviderQuoteLauncher({
  locale,
  floating = false,
}: {
  locale: Locale;
  floating?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className={`qic-provider-quote-launcher${floating ? " qic-provider-quote-launcher--floating" : ""}`}
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        data-provider-quote-launcher
      >
        {COPY[locale].launch}
      </button>
      {open ? (
        <ProviderQuoteDialog
          key={locale}
          locale={locale}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
