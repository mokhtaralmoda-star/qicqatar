import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw, ShieldCheck } from "lucide-react";
import { useLocation } from "wouter";
import { demoFlowFor, type DemoChoice, type DemoFlowProduct, type LocalizedText } from "@/lib/demo-flow-data";
import { localeOf, type Locale, type LocalProduct } from "@/lib/local-pages";
import "./demo-flow.css";

type DemoStep = 1 | 2 | 3 | "complete";
type DemoSelection = {
  profileId: string;
  coverageIds: string[];
  addonIds: string[];
};

type StoredSelection = Partial<DemoSelection> | null;

const STORAGE_PREFIX = "qic-demo-flow";
const HOTEL_ART_FALLBACK = "/qic-assets/hotels.png";
const DEMO_NOTICE: LocalizedText = {
  ar: "نسخة تجريبية — ليست خدمة QIC الرسمية",
  en: "Demo recreation — not an official QIC service",
};

const STEP_LABELS: Array<{ id: 1 | 2 | 3; label: LocalizedText }> = [
  { id: 1, label: { ar: "اختيار عينة", en: "Choose a sample" } },
  { id: 2, label: { ar: "اختيار التغطية", en: "Choose cover" } },
  { id: 3, label: { ar: "مراجعة العرض", en: "Review demo" } },
];

function localized(value: LocalizedText, locale: Locale) {
  return value[locale];
}

function defaultSelection(flow: DemoFlowProduct): DemoSelection {
  return {
    profileId: flow.profiles[0].id,
    coverageIds: flow.coverages.slice(0, 2).map(choice => choice.id),
    addonIds: [],
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === "string");
}

function safeSelection(value: StoredSelection, flow: DemoFlowProduct): DemoSelection {
  const fallback = defaultSelection(flow);
  const storedProfile = value && typeof value.profileId === "string" ? value.profileId : "";
  const profileId = flow.profiles.some(choice => choice.id === storedProfile) ? storedProfile : fallback.profileId;
  const validCoverageIds = new Set(flow.coverages.map(choice => choice.id));
  const validAddonIds = new Set((flow.addons ?? []).map(choice => choice.id));
  const storedCoverageIds = value && isStringArray(value.coverageIds) ? value.coverageIds : [];
  const coverageIds = storedCoverageIds.filter((id, index, ids) => validCoverageIds.has(id) && ids.indexOf(id) === index);
  for (const id of fallback.coverageIds) {
    if (coverageIds.length >= 2) break;
    if (!coverageIds.includes(id)) coverageIds.push(id);
  }
  const storedAddonIds = value && isStringArray(value.addonIds) ? value.addonIds : [];
  const addonIds = storedAddonIds.filter((id, index, ids) => validAddonIds.has(id) && ids.indexOf(id) === index);
  return { profileId, coverageIds, addonIds };
}

function loadSelection(storageKey: string, flow: DemoFlowProduct): DemoSelection {
  if (typeof window === "undefined") return defaultSelection(flow);
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return defaultSelection(flow);
    return safeSelection(JSON.parse(raw) as StoredSelection, flow);
  } catch {
    return defaultSelection(flow);
  }
}

function saveSelection(storageKey: string, selection: DemoSelection) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(selection));
  } catch {
    // Session storage can be unavailable in privacy modes; the flow remains usable in memory.
  }
}

function parseDemoStep(path: string, locale: Locale, productRoute: string): DemoStep {
  const prefix = `/${locale}/${productRoute}/demo/`;
  if (!path.startsWith(prefix)) return 1;
  const segment = path.slice(prefix.length).split(/[/?#]/, 1)[0];
  if (segment === "2") return 2;
  if (segment === "3") return 3;
  if (segment === "complete") return "complete";
  return 1;
}

function demoPath(locale: Locale, product: LocalProduct, step: 1 | 2 | 3 | "complete") {
  return `/${locale}/${product.route}/demo/${step}`;
}

function choiceText(choice: DemoChoice, locale: Locale) {
  return {
    label: localized(choice.label, locale),
    description: localized(choice.description, locale),
  };
}

function ChoiceCard({
  choice,
  locale,
  selected,
  onClick,
  role = "button",
}: {
  choice: DemoChoice;
  locale: Locale;
  selected: boolean;
  onClick: () => void;
  role?: "button" | "radio";
}) {
  const copy = choiceText(choice, locale);
  return (
    <button
      className={`qic-demo__choice${selected ? " qic-demo__choice--selected" : ""}`}
      type="button"
      role={role}
      aria-checked={role === "radio" ? selected : undefined}
      aria-pressed={role === "button" ? selected : undefined}
      onClick={onClick}
    >
      <span className="qic-demo__choice-mark" aria-hidden="true">
        {selected ? <Check size={17} strokeWidth={2.5} /> : null}
      </span>
      <span className="qic-demo__choice-copy">
        <span className="qic-demo__choice-label">{copy.label}</span>
        <span className="qic-demo__choice-description">{copy.description}</span>
      </span>
    </button>
  );
}

function RouteLink({
  href,
  children,
  onNavigate,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  onNavigate: (href: string) => void;
  className?: string;
}) {
  return (
    <a
      className={className}
      href={href}
      onClick={event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onNavigate(href);
      }}
    >
      {children}
    </a>
  );
}

export default function DemoFlow({ product }: { product: LocalProduct }) {
  const [location, navigate] = useLocation();
  const locale = localeOf(location);
  const flow = useMemo(() => demoFlowFor(product.id), [product.id]);
  const storageKey = `${STORAGE_PREFIX}:${product.id}`;
  const initialSelection = useMemo(() => loadSelection(storageKey, flow), [storageKey, flow]);
  const [selection, setSelection] = useState<DemoSelection>(initialSelection);
  const loadedStorageKey = useRef(storageKey);
  const skipNextSave = useRef(false);
  const [artSrc, setArtSrc] = useState(product.image === "/qic-assets/hotels-bg.png" ? HOTEL_ART_FALLBACK : product.image);
  const [artFailed, setArtFailed] = useState(false);

  const currentStep = parseDemoStep(location, locale, product.route);
  const productTitle = localized(product.title, locale);
  const selectedProfile = flow.profiles.find(choice => choice.id === selection.profileId) ?? flow.profiles[0];
  const selectedCoverages = flow.coverages.filter(choice => selection.coverageIds.includes(choice.id));
  const selectedAddons = (flow.addons ?? []).filter(choice => selection.addonIds.includes(choice.id));
  const nextArrow = locale === "ar" ? <ArrowLeft size={18} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />;
  const backArrow = locale === "ar" ? <ArrowRight size={18} aria-hidden="true" /> : <ArrowLeft size={18} aria-hidden="true" />;

  useEffect(() => {
    if (loadedStorageKey.current === storageKey) return;
    loadedStorageKey.current = storageKey;
    skipNextSave.current = true;
    setSelection(loadSelection(storageKey, flow));
  }, [flow, storageKey]);

  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    saveSelection(storageKey, selection);
  }, [selection, storageKey]);

  useEffect(() => {
    setArtSrc(product.image === "/qic-assets/hotels-bg.png" ? HOTEL_ART_FALLBACK : product.image);
    setArtFailed(false);
  }, [product.id, product.image]);

  const goTo = (href: string) => navigate(href);
  const restart = () => {
    const fresh = defaultSelection(flow);
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // The in-memory reset below still works if storage is unavailable.
    }
    setSelection(fresh);
    goTo(demoPath(locale, product, 1));
  };
  const toggleCoverage = (id: string) => {
    setSelection(previous => {
      if (previous.coverageIds.includes(id)) {
        if (previous.coverageIds.length <= 2) return previous;
        return { ...previous, coverageIds: previous.coverageIds.filter(existingId => existingId !== id) };
      }
      if (previous.coverageIds.length >= 3) return previous;
      return { ...previous, coverageIds: [...previous.coverageIds, id] };
    });
  };
  const toggleAddon = (id: string) => {
    setSelection(previous => ({
      ...previous,
      addonIds: previous.addonIds.includes(id)
        ? previous.addonIds.filter(existingId => existingId !== id)
        : [...previous.addonIds, id],
    }));
  };

  const renderStepOne = () => (
    <div className="qic-demo__step-panel" aria-labelledby="qic-demo-step-title">
      <div className="qic-demo__step-heading">
        <span className="qic-demo__step-kicker">01</span>
        <div>
          <h2 id="qic-demo-step-title">{locale === "ar" ? "اختر عينة ثابتة" : "Choose a fixed sample"}</h2>
          <p>{locale === "ar" ? "اختر أحد الأمثلة الجاهزة لعرض المسار فقط." : "Choose one ready-made example for the demonstration path only."}</p>
        </div>
      </div>
      <div className="qic-demo__choice-list" role="radiogroup" aria-label={locale === "ar" ? "عينات ثابتة" : "Fixed samples"}>
        {flow.profiles.map(choice => (
          <ChoiceCard
            key={choice.id}
            choice={choice}
            locale={locale}
            selected={selection.profileId === choice.id}
            role="radio"
            onClick={() => setSelection(previous => ({ ...previous, profileId: choice.id }))}
          />
        ))}
      </div>
      <div className="qic-demo__actions qic-demo__actions--end">
        <RouteLink href={demoPath(locale, product, 2)} onNavigate={goTo} className="qic-demo__button qic-demo__button--primary">
          <span>{locale === "ar" ? "متابعة" : "Continue"}</span>
          {nextArrow}
        </RouteLink>
      </div>
    </div>
  );

  const renderStepTwo = () => (
    <div className="qic-demo__step-panel" aria-labelledby="qic-demo-step-title">
      <div className="qic-demo__step-heading">
        <span className="qic-demo__step-kicker">02</span>
        <div>
          <h2 id="qic-demo-step-title">{locale === "ar" ? "اختر أمثلة التغطية" : "Choose cover examples"}</h2>
          <p>{locale === "ar" ? "اختر مثالين أو ثلاثة. لا توجد أسعار أو شروط ربط فعلية." : "Choose two or three examples. There are no prices or binding terms."}</p>
        </div>
      </div>
      <div className="qic-demo__option-group">
        <div className="qic-demo__group-heading">
          <h3>{locale === "ar" ? "خيارات غير مسعّرة" : "Non-priced options"}</h3>
          <span className="qic-demo__count">{selection.coverageIds.length}/3</span>
        </div>
        <div className="qic-demo__choice-list" role="group" aria-label={locale === "ar" ? "خيارات التغطية" : "Coverage options"}>
          {flow.coverages.map(choice => (
            <ChoiceCard
              key={choice.id}
              choice={choice}
              locale={locale}
              selected={selection.coverageIds.includes(choice.id)}
              onClick={() => toggleCoverage(choice.id)}
            />
          ))}
        </div>
        <p className="qic-demo__microcopy">
          {locale === "ar" ? "يجب أن تبقى عينتان على الأقل محددتين في هذا العرض." : "At least two examples stay selected in this demo."}
        </p>
      </div>
      {flow.addons ? (
        <div className="qic-demo__option-group qic-demo__option-group--addons">
          <div className="qic-demo__group-heading">
            <h3>{locale === "ar" ? "إضافات اختيارية ثابتة" : "Optional fixed add-ons"}</h3>
            <span className="qic-demo__group-note">{locale === "ar" ? "اختياري" : "Optional"}</span>
          </div>
          <div className="qic-demo__choice-list" role="group" aria-label={locale === "ar" ? "إضافات ثابتة" : "Fixed add-ons"}>
            {flow.addons.map(choice => (
              <ChoiceCard key={choice.id} choice={choice} locale={locale} selected={selection.addonIds.includes(choice.id)} onClick={() => toggleAddon(choice.id)} />
            ))}
          </div>
        </div>
      ) : null}
      <div className="qic-demo__actions qic-demo__actions--split">
        <RouteLink href={demoPath(locale, product, 1)} onNavigate={goTo} className="qic-demo__button qic-demo__button--secondary">
          {backArrow}
          <span>{locale === "ar" ? "رجوع" : "Back"}</span>
        </RouteLink>
        <RouteLink href={demoPath(locale, product, 3)} onNavigate={goTo} className="qic-demo__button qic-demo__button--primary">
          <span>{locale === "ar" ? "مراجعة العينة" : "Review sample"}</span>
          {nextArrow}
        </RouteLink>
      </div>
    </div>
  );

  const renderStepThree = () => (
    <div className="qic-demo__step-panel" aria-labelledby="qic-demo-step-title">
      <div className="qic-demo__step-heading">
        <span className="qic-demo__step-kicker">03</span>
        <div>
          <h2 id="qic-demo-step-title">{locale === "ar" ? "راجع تجربة العرض" : "Review the demo"}</h2>
          <p>{locale === "ar" ? "هذه مراجعة لعينة ثابتة وليست طلباً أو عرض سعر." : "This is a review of fixed examples, not an application or quote."}</p>
        </div>
      </div>
      <div className="qic-demo__summary" aria-label={locale === "ar" ? "ملخص العينة" : "Sample summary"}>
        <div className="qic-demo__summary-row">
          <div>
            <span className="qic-demo__summary-label">{locale === "ar" ? "العينة" : "Sample"}</span>
            <strong>{localized(selectedProfile.label, locale)}</strong>
            <span>{localized(selectedProfile.description, locale)}</span>
          </div>
          <RouteLink href={demoPath(locale, product, 1)} onNavigate={goTo} className="qic-demo__edit-link">
            {locale === "ar" ? "تعديل" : "Edit"}
          </RouteLink>
        </div>
        <div className="qic-demo__summary-row">
          <div>
            <span className="qic-demo__summary-label">{locale === "ar" ? "التغطية التوضيحية" : "Illustration cover"}</span>
            <ul className="qic-demo__summary-list">
              {selectedCoverages.map(choice => <li key={choice.id}>{localized(choice.label, locale)}</li>)}
            </ul>
          </div>
          <RouteLink href={demoPath(locale, product, 2)} onNavigate={goTo} className="qic-demo__edit-link">
            {locale === "ar" ? "تعديل" : "Edit"}
          </RouteLink>
        </div>
        {selectedAddons.length > 0 ? (
          <div className="qic-demo__summary-row">
            <div>
              <span className="qic-demo__summary-label">{locale === "ar" ? "الإضافات" : "Add-ons"}</span>
              <ul className="qic-demo__summary-list">
                {selectedAddons.map(choice => <li key={choice.id}>{localized(choice.label, locale)}</li>)}
              </ul>
            </div>
            <RouteLink href={demoPath(locale, product, 2)} onNavigate={goTo} className="qic-demo__edit-link">
              {locale === "ar" ? "تعديل" : "Edit"}
            </RouteLink>
          </div>
        ) : null}
      </div>
      <div className="qic-demo__terms">
        <ShieldCheck size={20} aria-hidden="true" />
        <p>{locale === "ar" ? "هذه أمثلة تعليمية غير ملزمة. لا تمثل شروطاً فعلية، ولا تنشئ وثيقة أو حجزاً أو تغطية." : "These are non-binding learning examples. They do not represent live terms or create a policy, booking, or cover."}</p>
      </div>
      <div className="qic-demo__actions qic-demo__actions--split">
        <RouteLink href={demoPath(locale, product, 2)} onNavigate={goTo} className="qic-demo__button qic-demo__button--secondary">
          {backArrow}
          <span>{locale === "ar" ? "تعديل الاختيارات" : "Edit choices"}</span>
        </RouteLink>
        <RouteLink href={demoPath(locale, product, "complete")} onNavigate={goTo} className="qic-demo__button qic-demo__button--primary">
          <span>{locale === "ar" ? "إنهاء تجربة العرض" : "Finish demo"}</span>
          {nextArrow}
        </RouteLink>
      </div>
    </div>
  );

  const renderComplete = () => (
    <div className="qic-demo__complete" aria-labelledby="qic-demo-complete-title" aria-live="polite">
      <div className="qic-demo__complete-mark" aria-hidden="true"><Check size={28} strokeWidth={2.5} /></div>
      <p className="qic-demo__complete-kicker">{locale === "ar" ? "اكتملت تجربة العرض" : "Demo complete"}</p>
      <h2 id="qic-demo-complete-title">{locale === "ar" ? "انتهت الجولة التوضيحية" : "The demonstration tour has ended"}</h2>
      <div className="qic-demo__final-message">
        <strong>{locale === "ar" ? "اكتملت تجربة العرض. لم يتم إصدار تأمين أو إجراء حجز أو خصم أي مبلغ." : "The demo is complete. No insurance was issued, no booking was made, and no amount was charged."}</strong>
        <span>{localized(DEMO_NOTICE, locale)}</span>
      </div>
      <p className="qic-demo__complete-copy">{locale === "ar" ? "لم نطلب تسجيل دخول أو رمز تحقق أو معلومات شخصية أو مالية أو مستندات. لا توجد وثيقة أو رقم بوليصة أو شهادة صادرة." : "No login, OTP, personal or financial details, or documents were requested. No policy number, certificate, or document was issued."}</p>
      <div className="qic-demo__actions qic-demo__actions--center">
        <button className="qic-demo__button qic-demo__button--secondary" type="button" onClick={restart}>
          <RotateCcw size={17} aria-hidden="true" />
          <span>{locale === "ar" ? "إعادة التجربة" : "Restart demo"}</span>
        </button>
        <RouteLink href={`/${locale}/${product.route}`} onNavigate={goTo} className="qic-demo__button qic-demo__button--primary">
          <span>{locale === "ar" ? "العودة إلى المنتج" : "Back to product"}</span>
          {nextArrow}
        </RouteLink>
        <RouteLink href={`/${locale}`} onNavigate={goTo} className="qic-demo__text-link">
          {locale === "ar" ? "العودة إلى الصفحة الرئيسية" : "Back to home"}
        </RouteLink>
      </div>
    </div>
  );

  return (
    <section className="qic-demo" dir={locale === "ar" ? "rtl" : "ltr"} data-demo-only="true" aria-labelledby="qic-demo-title">
      <div className="qic-demo__inner">
        <div className="qic-demo__notice" role="note">
          <ShieldCheck size={19} aria-hidden="true" />
          <strong>{localized(DEMO_NOTICE, locale)}</strong>
        </div>
        <article className="qic-demo__card">
          <aside className="qic-demo__art" aria-label={locale === "ar" ? "صورة المنتج التوضيحية" : "Illustrative product art"}>
            <div className="qic-demo__art-orb qic-demo__art-orb--one" />
            <div className="qic-demo__art-orb qic-demo__art-orb--two" />
            {!artFailed ? <img src={artSrc} alt="" onError={() => setArtFailed(true)} /> : <div className="qic-demo__art-fallback">{productTitle}</div>}
            <span className="qic-demo__art-tag">{locale === "ar" ? "عرض توضيحي" : "DEMO VIEW"}</span>
          </aside>
          <div className="qic-demo__body">
            <header className="qic-demo__header">
              <p className="qic-demo__eyebrow"><ShieldCheck size={16} aria-hidden="true" />{locale === "ar" ? "مسار آمن تجريبي" : "Safe demo path"}</p>
              <h1 id="qic-demo-title">{productTitle}</h1>
              <p>{locale === "ar" ? "استكشف تجربة قصيرة باستخدام اختيارات نموذجية ثابتة." : "Explore a short journey using fixed sample choices."}</p>
            </header>
            <nav className="qic-demo__stepper" aria-label={locale === "ar" ? "خطوات العرض" : "Demo steps"}>
              {STEP_LABELS.map(step => {
                const isCurrent = currentStep === step.id;
                const isComplete = currentStep === "complete" || (typeof currentStep === "number" && currentStep > step.id);
                return (
                  <RouteLink
                    key={step.id}
                    href={demoPath(locale, product, step.id)}
                    onNavigate={goTo}
                    className={`qic-demo__step${isCurrent ? " qic-demo__step--current" : ""}${isComplete ? " qic-demo__step--complete" : ""}`}
                  >
                    <span className="qic-demo__step-number">{isComplete ? <Check size={14} strokeWidth={2.6} /> : step.id}</span>
                    <span>{localized(step.label, locale)}</span>
                  </RouteLink>
                );
              })}
            </nav>
            {currentStep === "complete" ? renderComplete() : currentStep === 1 ? renderStepOne() : currentStep === 2 ? renderStepTwo() : renderStepThree()}
            <footer className="qic-demo__footer-note">
              <span>{locale === "ar" ? "لا يوجد تسعير فعلي" : "No live quote"}</span>
              <span aria-hidden="true">·</span>
              <span>{locale === "ar" ? "لا يتم حفظ بيانات شخصية" : "No personal data is saved"}</span>
            </footer>
          </div>
        </article>
      </div>
    </section>
  );
}
