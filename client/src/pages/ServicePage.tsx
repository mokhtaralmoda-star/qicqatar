import { useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";
import Home from "./Home";
import {
  claimSourceForRoute,
  localizedSourceHref,
  motorPhoneEntry,
  serviceEvidence,
  serviceSourceLinks,
  type ServiceLocale,
} from "@/lib/service-ui/entry-data";
import { localeOf, routeWithoutLocale } from "@/lib/local-pages";
import "./service-pages.css";

type ServiceCopy = {
  title: string;
  description: string;
};

function SourceNote({
  locale,
  sourcePath,
  sourceUrl,
}: {
  locale: ServiceLocale;
  sourcePath: string;
  sourceUrl: string;
}) {
  const ar = locale === "ar";
  return (
    <p className="service-source-note">
      <strong>{ar ? "المصدر المرصود:" : "Observed source:"}</strong>{" "}
      <a href={sourceUrl} target="_blank" rel="noreferrer">
        {sourceUrl}
      </a>
      <br />
      <span>
        {ar ? "ملف الالتقاط المحلي: " : "Local capture: "}
        <code>{sourcePath}</code>
      </span>
    </p>
  );
}

function FlowShell({
  locale,
  onBack,
  children,
  sourcePath,
  sourceUrl,
}: {
  locale: ServiceLocale;
  onBack: () => void;
  children: ReactNode;
  sourcePath?: string;
  sourceUrl?: string;
}) {
  const ar = locale === "ar";
  const BackIcon = ar ? ArrowRight : ArrowLeft;
  return (
    <section className="service-flow-widget" dir={ar ? "rtl" : "ltr"}>
      <header className="flow-widget__header">
        <div className="flow-widget__header-top">
          <button
            className={`flow-widget__header-return${ar ? " flow-widget__header-return--rtl" : ""}`}
            type="button"
            aria-label={ar ? "العودة" : "Back"}
            onClick={onBack}
          >
            <BackIcon size={24} aria-hidden="true" />
          </button>
          <div className="flow__logo">
            <a className="flow__logo-link" href={`/${locale}`} aria-label="QIC">
              <img src="/qic-logo.svg" alt="QIC" />
            </a>
          </div>
        </div>
        <div className="progress" aria-label={ar ? "التقدم" : "Progress"}>
          <div className="scale-progress">
            <span className="light" />
            <span className="green" />
          </div>
        </div>
      </header>
      <div className="flow-widget__content">{children}</div>
      {sourcePath && sourceUrl ? (
        <SourceNote
          locale={locale}
          sourcePath={sourcePath}
          sourceUrl={sourceUrl}
        />
      ) : null}
      <footer className="flow-widget__bottom">
        <div className="footer-widget__help-popup__btn">
          <ShieldCheck size={20} aria-hidden="true" />
          <a href={`/${locale}/contacts`}>
            {ar ? "هل تحتاج مساعدة؟ اتصل بنا" : "Need help? Contact us"}
          </a>
        </div>
      </footer>
    </section>
  );
}

function MotorPhonePreview({
  locale,
  onBack,
}: {
  locale: ServiceLocale;
  onBack: () => void;
}) {
  const ar = locale === "ar";
  const [phone, setPhone] = useState("+974 ");
  const labels = motorPhoneEntry.labels;
  return (
    <FlowShell
      locale={locale}
      onBack={onBack}
      sourcePath={motorPhoneEntry.localCapture[locale]}
      sourceUrl={motorPhoneEntry.sourceUrl[locale]}
    >
      <div className="flow-card">
        <header className="flow-card-section">
          <h2 className="flow-card__title">{labels.title[locale]}</h2>
          <p className="flow-card__subtitle">
            {ar
              ? "هذا قالب الدخول العام المرصود لتدفق motor فقط، وليس شاشة تجديد مؤكدة."
              : "This is the observed public motor entry template only, not a verified renewal screen."}
          </p>
        </header>
        <div className="service-local-only" role="note">
          {ar
            ? "معاينة محلية فقط: لا SMS، ولا reCAPTCHA، ولا طلبات شبكة، ولا حفظ للهاتف. زر المتابعة معطل عمداً."
            : "Local preview only: no SMS, no reCAPTCHA, no network request, and no phone storage. Continue is intentionally disabled."}
        </div>
        <div className="flow-card__content">
          <div
            className="ds-base-phone-input"
            data-service-interaction="local-only"
          >
            <div className="ds-base-input">
              <div className="ds-base-input__wrapper">
                <div className="ds-base-input__content-before">
                  <div className="ds-country-select" aria-hidden="true">
                    <span className="ds-country-flag">QA</span>
                  </div>
                </div>
                <div className="ds-base-input__inner">
                  <input
                    className="ds-base-input__field"
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    value={phone}
                    aria-label={
                      ar
                        ? "رقم الجوال — معاينة محلية فقط"
                        : "Mobile number — local preview only"
                    }
                    onChange={event => setPhone(event.currentTarget.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="flow-card__controls">
          <button
            className="ds-base-button ds-base-button--large ds-base-button--primary"
            type="button"
            disabled
            aria-disabled="true"
          >
            <span className="ds-base-button__content">
              <span className="ds-base-button__content-inner">
                {labels.continue[locale]}
              </span>
              <ArrowLeft size={20} aria-hidden="true" />
            </span>
          </button>
          <div className="reminder">
            <p className="reminder__text">{labels.reminder[locale]}</p>
          </div>
          <div
            className="recaptcha-badge"
            aria-label={ar ? "ملاحظة المصدر" : "Source note"}
          >
            <p className="recaptcha-badge__text">
              {labels.recaptcha[locale]} —{" "}
              {ar
                ? "نسخة محلية لا تشغّلها"
                : "not run in this local recreation"}
            </p>
          </div>
        </div>
      </div>
    </FlowShell>
  );
}

function SourceBlocker({
  locale,
  title,
  copy,
  icon,
  sourceUrl,
  sourcePath,
  links = [],
  onBack,
}: {
  locale: ServiceLocale;
  title: string;
  copy: string;
  icon: ReactNode;
  sourceUrl: string;
  sourcePath: string;
  links?: { label: string; href: string }[];
  onBack: () => void;
}) {
  const ar = locale === "ar";
  return (
    <FlowShell
      locale={locale}
      onBack={onBack}
      sourcePath={sourcePath}
      sourceUrl={sourceUrl}
    >
      <div className="flow-card service-blocker">
        <div>
          <div className="service-blocker__icon" aria-hidden="true">
            {icon}
          </div>
          <h2 className="flow-card__title">{title}</h2>
        </div>
        <p className="service-blocker__copy">{copy}</p>
        {links.length ? (
          <ul
            className="service-source-list"
            aria-label={ar ? "روابط المصدر" : "Source links"}
          >
            {links.map(link => (
              <li key={link.href}>
                <a href={link.href} target="_blank" rel="noreferrer">
                  <span>{link.label}</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="service-blocker__actions">
          <a
            className="ds-base-button ds-base-button--large ds-base-button--primary"
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            <span className="ds-base-button__content">
              <span className="ds-base-button__content-inner">
                {ar ? "فتح المصدر الرسمي" : "Open official source"}
              </span>
              <ExternalLink size={18} aria-hidden="true" />
            </span>
          </a>
          <a
            className="ds-base-button ds-base-button--large ds-base-button--secondary"
            href={`/${locale}/contacts`}
          >
            {ar ? "التواصل مع قطر للتأمين" : "Contact QIC"}
          </a>
        </div>
      </div>
    </FlowShell>
  );
}

function ContactPage({ locale }: { locale: ServiceLocale }) {
  const ar = locale === "ar";
  return (
    <section className="service-contact-grid" dir={ar ? "rtl" : "ltr"}>
      <a className="service-contact-card" href="tel:8000742">
        <Phone aria-hidden="true" />
        <h2>{ar ? "الهاتف الرسمي" : "Official phone"}</h2>
        <p dir="ltr">8 000 742</p>
      </a>
      <a className="service-contact-card" href="mailto:info@qic.com.qa">
        <Mail aria-hidden="true" />
        <h2>{ar ? "البريد الرسمي" : "Official email"}</h2>
        <p>info@qic.com.qa</p>
      </a>
      <article className="service-contact-card">
        <ShieldCheck aria-hidden="true" />
        <h2>{ar ? "الخصوصية" : "Privacy"}</h2>
        <p>
          {ar
            ? "هذه نسخة واجهة غير رسمية. الروابط أعلاه تواصل مباشر مع قطر للتأمين، ولا يرسل هذا الموقع بيانات تلقائياً."
            : "This is an unofficial interface recreation. The links above contact QIC directly; this site sends no data automatically."}
        </p>
      </article>
    </section>
  );
}

export default function ServicePage() {
  const [path, navigate] = useLocation();
  const locale = localeOf(path);
  const ar = locale === "ar";
  const route = routeWithoutLocale(path);
  const isClaims =
    route === "claims" ||
    route.startsWith("claims/") ||
    route.startsWith("insurance-claim/");
  const isRenew =
    route === "insurance-renewal" || route.startsWith("insurance-renewal/");
  const isLogin = route === "account" || route.startsWith("account/");
  const isContacts = route === "contacts" || route.startsWith("contacts/");
  const claimSource = claimSourceForRoute(route, locale);

  let copy: ServiceCopy;
  if (isClaims) {
    copy = claimSource
      ? {
          title: claimSource.label[locale],
          description: ar
            ? "لم تُحفظ في المشروع لقطة HTML أو قالب تفاعلي عام لهذه المطالبة. لا نستبدل نقطة الدخول بحقول حادث أو رفع مستندات أو رقم تتبع مُختلق."
            : "No HTML capture or public interactive template for this claim entry is preserved in the project. We do not replace it with invented incident fields, uploads, or a tracking number.",
        }
      : {
          title: ar ? "المطالبات" : "Claims",
          description: ar
            ? "روابط المطالبات العامة معروفة من الهيدر، لكن قالب نقطة الدخول التفاعلي غير محفوظ. لا نعرض نموذج مطالبة أو رفع مستندات أو تتبع مُختلق."
            : "The public claims links are known from the header, but the interactive entry template is not preserved. We do not show an invented claim form, upload, or tracker.",
        };
  } else if (isRenew) {
    copy = {
      title: ar ? "تجديد التأمين" : "Renew policy",
      description: ar
        ? "المصدر العام المحفوظ يثبت قالب إدخال الهاتف لتدفق motor، لكنه لا يثبت شاشة تجديد مستقلة. نعرض القالب المرصود فقط ولا ندّعي إتمام التجديد."
        : "The preserved public evidence confirms a motor phone-entry template, but not a separate renewal screen. We show only the observed template and do not claim renewal completion.",
    };
  } else if (isLogin) {
    copy = {
      title: ar ? "تسجيل الدخول" : "Login",
      description: ar
        ? "رابط دخول العملاء معروف من الهيدر، لكن HTML/CSS التفاعلي للدخول غير محفوظ هنا. لذلك لا نطلب كلمة مرور أو هاتفاً أو رمز OTP أو هوية ولا نحاكي تسجيل الدخول."
        : "The customer login link is known from the header, but its interactive HTML/CSS is not preserved here. We therefore ask for no password, phone, OTP, or identity and do not simulate sign-in.",
    };
  } else {
    copy = {
      title: ar ? "تواصل معنا" : "Get in touch",
      description: ar
        ? "تواصل مباشر مع قطر للتأمين فقط؛ لا تُرسل هذه النسخة بيانات تلقائياً."
        : "Direct contact links to QIC only; this recreation sends no data automatically.",
    };
  }

  const title = `${copy.title} — ${ar ? "واجهة غير رسمية" : "Unofficial interface"}`;
  const back = () => navigate(`/${locale}`);

  let content: ReactNode;
  if (isContacts) {
    content = <ContactPage locale={locale} />;
  } else if (isRenew) {
    content = <MotorPhonePreview locale={locale} onBack={back} />;
  } else if (isClaims) {
    const links = claimSource
      ? [
          {
            label: claimSource.label[locale],
            href: localizedSourceHref(claimSource.href, locale),
          },
        ]
      : serviceSourceLinks.claims.map(link => ({
          label: link.label[locale],
          href: localizedSourceHref(link.href, locale),
        }));
    content = (
      <SourceBlocker
        locale={locale}
        title={copy.title}
        copy={copy.description}
        icon={<AlertTriangle size={34} />}
        sourceUrl={
          claimSource
            ? localizedSourceHref(claimSource.href, locale)
            : `https://qic.online/${locale}/claims`
        }
        sourcePath={serviceEvidence.claims}
        links={links}
        onBack={back}
      />
    );
  } else if (isLogin) {
    content = (
      <SourceBlocker
        locale={locale}
        title={copy.title}
        copy={copy.description}
        icon={<LockKeyhole size={34} />}
        sourceUrl={localizedSourceHref(serviceSourceLinks.account.href, locale)}
        sourcePath={serviceEvidence.account}
        onBack={back}
      />
    );
  } else {
    content = <ContactPage locale={locale} />;
  }

  return (
    <Home
      title={title}
      viewKey={path}
      showDemoNotice
      content={
        <main className="qic-service-page" id="main-content">
          <div className="qic-service-breadcrumb">
            <a href={`/${locale}`}>{ar ? "الرئيسية" : "Home"}</a>
            <span aria-hidden="true">/</span>
            <span>{copy.title}</span>
          </div>
          <div className="qic-service-heading">
            <h1>{copy.title}</h1>
            {!isContacts ? <p>{copy.description}</p> : null}
          </div>
          {content}
        </main>
      }
    />
  );
}
