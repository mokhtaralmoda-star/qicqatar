export type LifeClassicCoverageLocale = "ar" | "en";

type PlanId = "plus" | "classic";

type CoverageRow = {
  title?: string;
  description: string;
  plus: boolean | string;
  classic: boolean | string;
};

type CoverageCopy = {
  dir: "rtl" | "ltr";
  header: string;
  close: string;
  badge: string;
  plans: Record<PlanId, { name: string; price: string }>;
  rows: readonly CoverageRow[];
};

const sourceKeyPrefix = "landing.life.sequre_classic";

/**
 * Public, source-linked copy recovered from the Classic flow dictionaries.
 * The modal is intentionally static: no forms, inputs, requests, lead data, or quote data.
 */
export const lifeClassicCoverageCopy: Record<
  LifeClassicCoverageLocale,
  CoverageCopy
> = {
  ar: {
    dir: "rtl",
    header: "تفاصيل التغطية",
    close: "إغلاق",
    badge: "🔥 يفضله العملاء",
    plans: {
      plus: { name: "بلس", price: "بداية من 450 ر.ق" },
      classic: { name: "كلاسيك", price: "بداية من 370 ر.ق" },
    },
    rows: [
      {
        title: "الوفاة المفاجئة",
        description: "دفعة لمرة واحدة في حالة الوفاة نتيجة حادث",
        plus: true,
        classic: true,
      },
      {
        title: "الوفاة لأسباب طبيعية",
        description: "دفعة لمرة واحدة في حالة الوفاة بسبب حالة صحية حرجة",
        plus: true,
        classic: true,
      },
      {
        title: "نفقات الإعادة إلى الوطن",
        description:
          "سنغطي نفقات إعادة الجثمان إلى الوطن في حالة الوفاة أثناء التواجد خارج البلاد",
        plus: true,
        classic: false,
      },
      {
        title: "العجز الكلي الدائم",
        description:
          "سندفع لك المبلغ كاملاً دفعة واحدة إذا تسبّب حادث في فقدانك القدرة على العمل بشكل دائم",
        plus: true,
        classic: false,
      },
      {
        title: "الوفاة في وسائل النقل العامة أو الطائرات",
        description:
          "دفع تعويض إضافي في حالة الوفاة نتيجة حادث أثناء ركوب الحافلة أو القطار أو الطائرة",
        plus: true,
        classic: false,
      },
      {
        description: "السن المسموح به",
        plus: "18 إلى 70 سنة",
        classic: "18 إلى 65 سنة",
      },
    ],
  },
  en: {
    dir: "ltr",
    header: "What's covered",
    close: "Close",
    badge: "🔥 People’s choice",
    plans: {
      plus: { name: "Plus", price: "From QAR 450" },
      classic: { name: "Classic", price: "From QAR 370" },
    },
    rows: [
      {
        title: "Accidental loss of life",
        description: "A one-time payment if you pass away due to an accident",
        plus: true,
        classic: true,
      },
      {
        title: "Loss of life due to natural causes",
        description:
          "A one-time payment if you pass away due to a critical health condition",
        plus: true,
        classic: true,
      },
      {
        title: "Repatriation expenses",
        description:
          "We’ll cover the cost of bringing your body home if the worst happens while you're abroad",
        plus: true,
        classic: false,
      },
      {
        title: "Permanent total disability",
        description:
          "We’ll pay lump sum if an accident leaves you unable to work ever again",
        plus: true,
        classic: false,
      },
      {
        title: "Loss of life on public transport or plane",
        description:
          "Extra payout if an accident happens while you're on a bus, train, or plane",
        plus: true,
        classic: false,
      },
      {
        description: "Age eligibility",
        plus: "18-70",
        classic: "18-65",
      },
    ],
  },
};

const escapeHtml = (value: string): string =>
  value.replace(
    /[&<>"']/g,
    character =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character
  );

const renderStatusIcon = (covered: boolean): string =>
  covered
    ? `<svg class="qic-life-classic-coverage__status-icon" aria-hidden="true" width="24" height="24" style="display:inline-block;min-width:24px;min-height:24px" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M18.2071 7.29289C18.5976 7.68342 18.5976 8.31658 18.2071 8.70711L11.2071 15.7071C10.8166 16.0976 10.1834 16.0976 9.79289 15.7071L5.79289 11.7071C5.40237 11.3166 5.40237 10.6834 5.79289 10.2929C6.18342 9.90237 6.81658 9.90237 7.20711 10.2929L10.5 13.5858L16.7929 7.29289C17.1834 6.90237 17.8166 6.90237 18.2071 7.29289Z" fill="currentColor"></path></svg>`
    : `<svg class="qic-life-classic-coverage__status-icon" aria-hidden="true" width="24" height="24" style="display:inline-block;min-width:24px;min-height:24px" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M5.29289 5.29289C5.68342 4.90237 6.31658 4.90237 6.70711 5.29289L12 10.5858L17.2929 5.29289C17.6834 4.90237 18.3166 4.90237 18.7071 5.29289C19.0976 5.68342 19.0976 6.31658 18.7071 6.70711L13.4142 12L18.7071 17.2929C19.0976 17.6834 19.0976 18.3166 18.7071 18.7071C18.3166 19.0976 17.6834 19.0976 17.2929 18.7071L12 13.4142L6.70711 18.7071C6.31658 19.0976 5.68342 19.0976 5.29289 18.7071C4.90237 18.3166 4.90237 17.6834 5.29289 17.2929L10.5858 12L5.29289 6.70711C4.90237 6.31658 4.90237 5.68342 5.29289 5.29289Z" fill="currentColor"></path></svg>`;

const renderPlanBadge = (copy: CoverageCopy): string =>
  `<span class="ds-base-badge ds-base-badge--neutral ds-base-badge--small ds-base-badge--filled ds-base-badge--rounded plans-table__badge"><span class="ds-base-badge__text">${escapeHtml(copy.badge)}</span></span>`;

const renderDesktopTable = (copy: CoverageCopy): string => {
  const plan = (id: PlanId): string => {
    const current = copy.plans[id];
    return `<div class="plans-table__cell plans-table__cell--justify-end" data-local-coverage-plan="${id}">${id === "plus" ? renderPlanBadge(copy) : ""}<div class="plans-table__plan-name heading-5">${escapeHtml(current.name)}</div><div class="plans-table__plan-price text-small-regular">${escapeHtml(current.price)}</div></div>`;
  };

  const rows = copy.rows
    .map(
      (row, index) =>
        `<div class="plans-table__cell plans-table__cell--title" data-local-coverage-row="${index + 1}">${row.title ? `<div class="plans-table__title heading-6">${escapeHtml(row.title)}</div>` : ""}<div class="plans-table__description text-small-medium">${escapeHtml(row.description)}</div></div><div class="plans-table__cell" data-local-coverage-row="${index + 1}" data-coverage-plan="plus" data-covered="${String(row.plus !== false)}">${typeof row.plus === "string" ? `<span class="plans-table__age text-small-medium">${escapeHtml(row.plus)}</span>` : renderStatusIcon(row.plus)}</div><div class="plans-table__cell" data-local-coverage-row="${index + 1}" data-coverage-plan="classic" data-covered="${String(row.classic !== false)}">${typeof row.classic === "string" ? `<span class="plans-table__age text-small-medium">${escapeHtml(row.classic)}</span>` : renderStatusIcon(row.classic)}</div>`
    )
    .join("");

  return `<div class="plans-table" data-local-coverage-view="desktop"><div class="plans-table__cell is-empty" aria-hidden="true"></div>${plan("plus")}${plan("classic")}${rows}</div>`;
};

const renderMobileTable = (copy: CoverageCopy): string => {
  const planColumn = (id: PlanId): string => {
    const current = copy.plans[id];
    return `<div class="table__column" data-local-coverage-plan="${id}"><div class="table__cell table__cell--header"><div class="table__header-text"><div class="table__header-badge">${id === "plus" ? renderPlanBadge(copy) : ""}</div><div class="table__plan-name heading-6">${escapeHtml(current.name)}</div><div class="table__plan-price text-small-medium">${escapeHtml(current.price)}</div></div></div>${copy.rows
      .map(
        (row, index) =>
          `<div class="table__cell text-small-medium" data-local-coverage-row="${index + 1}" data-coverage-plan="${id}" data-covered="${String(row[id] !== false)}">${typeof row[id] === "string" ? `<span class="table__default-option">${escapeHtml(row[id] as string)}</span>` : renderStatusIcon(row[id] as boolean)}</div>`
      )
      .join("")}</div>`;
  };

  const labels = copy.rows
    .map(
      (row, index) =>
        `<div class="table__cell" data-local-coverage-row="${index + 1}"><div class="table__cell-title text-medium">${row.title ? escapeHtml(row.title) : escapeHtml(row.description)}</div></div>`
    )
    .join("");

  return `<div class="table" data-local-coverage-view="mobile"><div class="table__content"><div class="table__column table__column--labels"><div class="table__cell table__cell--header" aria-hidden="true"></div>${labels}</div>${planColumn("plus")}${planColumn("classic")}</div></div>`;
};

const renderCloseIcon = (): string =>
  `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M14.1213 8.46447L12 10.5858L9.87867 8.46447C9.48815 8.07394 8.85499 8.07394 8.46447 8.46447C8.07395 8.85499 8.07395 9.48815 8.46447 9.87868L10.5858 12L8.46447 14.1213C8.07395 14.5118 8.07395 15.145 8.46447 15.5355C8.85499 15.926 9.48815 15.926 9.87867 15.5355L12 13.4142L14.1213 15.5355C14.5118 15.926 15.145 15.926 15.5355 15.5355C15.926 15.145 15.926 14.5118 15.5355 14.1213L13.4142 12L15.5355 9.87868C15.926 9.48815 15.926 8.85499 15.5355 8.46447C15.145 8.07394 14.5118 8.07394 14.1213 8.46447Z" fill="currentColor"></path></svg>`;

/**
 * Returns a static, sanitized rendering of the source Coverage modal.
 * The parent adapter owns opening, focus restoration, Tab trapping, Escape, and cleanup.
 */
export function lifeClassicCoverageMarkup(
  locale: LifeClassicCoverageLocale
): string {
  const selectedLocale: LifeClassicCoverageLocale =
    locale === "ar" ? "ar" : "en";
  const copy = lifeClassicCoverageCopy[selectedLocale];
  const titleId = `life-classic-coverage-title-${selectedLocale}`;

  return `<div class="qic-life-classic-coverage ds-modal ds-modal--side${copy.dir === "rtl" ? " ds-modal--rtl rtl" : ""}" data-local-coverage-dialog data-local-coverage-mode="side" data-locale="${selectedLocale}" dir="${copy.dir}" hidden aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="${titleId}">
  <div class="ds-modal__backdrop qic-life-classic-coverage__backdrop" data-local-coverage-backdrop></div>
  <div class="ds-modal__inner qic-life-classic-coverage__inner">
    <section class="ds-modal__root qic-life-classic-coverage__root" role="document">
      <button class="ds-modal__close-btn qic-life-classic-coverage__top-close" data-local-coverage-close data-test="ModalQC-close" type="button" aria-label="${escapeHtml(copy.close)}">${renderCloseIcon()}</button>
      <header class="ds-modal__header qic-life-classic-coverage__header">
        <h2 class="ds-modal__header-title plans__header ${selectedLocale === "ar" ? "heading-3" : "heading-4"}" id="${titleId}">${escapeHtml(copy.header)}</h2>
      </header>
      <div class="ds-modal__content qic-life-classic-coverage__content">
        <div class="plans qic-life-classic-coverage__plans">${renderDesktopTable(copy)}${renderMobileTable(copy)}</div>
        <div class="plans__close-button qic-life-classic-coverage__close-button">
          <button class="ds-base-button ds-base-button--medium ds-base-button--outline text-medium ds-base-button--wide" data-local-coverage-close type="button"><span class="ds-base-button__content"><span class="ds-base-button__content-inner">${escapeHtml(copy.close)}</span></span></button>
        </div>
      </div>
    </section>
  </div>
</div>`;
}

export const lifeClassicCoverageSourceKeyPrefix = sourceKeyPrefix;
