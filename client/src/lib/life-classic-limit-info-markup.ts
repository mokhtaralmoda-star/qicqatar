import type { LifeClassicCoverageLocale } from "./life-classic-coverage-markup";
import { lifeClassicLimitCoverRows } from "./life-classic-limit-cover-reference";
import type { LifeClassicReferencePlan } from "./life-classic-reference-flow";

const text = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Source PolicyLimitDescription table + ModalQC side/outline chrome.
 * Plus and Classic cover rows come from life-classic-limit-cover-reference;
 * an unknown total keeps the explicit unavailable note.
 */
export function lifeClassicLimitInfoMarkup(
  locale: LifeClassicCoverageLocale,
  amount: string,
  plan: LifeClassicReferencePlan = "plus"
): string {
  const ar = locale === "ar";
  const maximum = /^\d+$/.test(amount)
    ? new Intl.NumberFormat("en-US").format(Number(amount))
    : "";
  const title = ar ? "حدود التأمين" : "Limits information";
  const subtitle = maximum
    ? ar
      ? `الحد الأقصى: ${maximum} ر.ق`
      : `Maximum QAR ${maximum}`
    : "";
  const close = ar ? "إغلاق" : "Close";
  const covers = lifeClassicLimitCoverRows(locale, amount, plan);
  const unavailable = ar
    ? "تفاصيل كل تغطية ومبلغها غير متاحة لهذا الخيار في المرجع الحالي."
    : "Individual cover details and amounts are not available for this option in the current reference.";
  const coverMarkup =
    covers
      ?.map(
        cover => `<div class="covers__item text-medium" data-local-limit-info-cover>
          <div class="covers__item-info">
            <div class="covers__item-name text-medium">${text(cover.name)}</div>
            <div class="covers__item-description text-small-regular">${text(cover.description)}</div>
          </div>
          <div class="covers__item-price">${ar ? `${new Intl.NumberFormat("en-US").format(cover.amount)} ر.ق` : `QAR ${new Intl.NumberFormat("en-US").format(cover.amount)}`}</div>
        </div>`
      )
      .join("") ?? "";
  const describedBy = covers
    ? "life-classic-limit-info-covers"
    : "life-classic-limit-info-unavailable";
  return `<div class="qic-life-classic-coverage qic-life-classic-limit-info ds-modal ds-modal--side${ar ? " ds-modal--rtl rtl" : ""}" data-local-limit-info-dialog hidden aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="life-classic-limit-info-title" aria-describedby="${describedBy}" dir="${ar ? "rtl" : "ltr"}">
  <div class="ds-modal__backdrop qic-life-classic-coverage__backdrop" data-local-limit-info-backdrop></div>
  <div class="ds-modal__inner qic-life-classic-coverage__inner">
    <section class="ds-modal__root qic-life-classic-coverage__root" role="document">
      <header class="ds-modal__header qic-life-classic-coverage__header qic-life-classic-limit-info__header">
        <h2 class="ds-modal__header-title plan__title heading-4" id="life-classic-limit-info-title">${title}</h2>
        <span class="plan__description text-small-regular" data-local-limit-info-maximum>${subtitle}</span>
      </header>
      <div class="ds-modal__content qic-life-classic-coverage__content">
        <div class="covers" id="life-classic-limit-info-covers" data-local-limit-info-covers data-reference-status="${covers ? "source-backed-reference" : "service-data-unavailable"}"${covers ? ` data-reference-plan="${plan}" data-reference-copy-source="${ar ? "observed-original-dialog" : "public-qic-translation-pair"}"` : ""}>${coverMarkup}</div>
        ${covers ? "" : `<p class="qic-life-classic-limit-info__unavailable text-medium" id="life-classic-limit-info-unavailable" role="note">${unavailable}</p>`}
      </div>
      <footer class="ds-modal__footer qic-life-classic-limit-info__footer">
        <button class="ds-base-button ds-base-button--large ds-base-button--outline ds-modal__footer-close" data-local-limit-info-close type="button"><span class="ds-base-button__content-inner">${close}</span></button>
      </footer>
    </section>
    <button class="ds-modal__close-btn qic-life-classic-coverage__top-close" data-local-limit-info-close type="button" aria-label="${close}"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M6 6 18 18M18 6 6 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path></svg></button>
  </div>
</div>`;
}
