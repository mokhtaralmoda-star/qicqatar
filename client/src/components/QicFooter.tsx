import { useEffect, useRef, useState } from "react";
import { image } from "@/lib/qic-data";
import "./qic-footer.css";

const QIC_ORIGIN = "https://qic.online";
const CONTACTS_URL = `${QIC_ORIGIN}/en/contacts`;
const COMPLAINTS_URL = `${QIC_ORIGIN}/en/complaint`;
const QR_CODE_DATA_URI =
  "data:image/png;base64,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";

type FooterLink = { label: string; href: string; external?: boolean };
type FooterColumn = { title: string; links: FooterLink[] };
type SupportMenuProps = { label: string; links: FooterLink[] };

const qic = (path: string) => `${QIC_ORIGIN}/en/${path}`;
const external = (href: string): FooterLink => ({
  label: href,
  href,
  external: true,
});

const footerColumns: FooterColumn[] = [
  {
    title: "Insurance",
    links: [
      { label: "Car", href: qic("car-insurance") },
      { label: "Travel outbound", href: qic("travel-insurance") },
      {
        label: "Travel inbound",
        href: qic("product/inbound-travel-insurance"),
      },
      { label: "Boat & yacht", href: qic("boat-yacht-insurance") },
      { label: "Home contents", href: qic("home-insurance") },
      { label: "Personal accidents", href: qic("personal-accident-insurance") },
      { label: "Business shield", href: qic("business-shield") },
      { label: "Golf", href: qic("golf-insurance") },
      { label: "Business insurance", href: qic("business-insurance") },
      { label: "Visitors", href: qic("visitors") },
      { label: "School fees protection", href: qic("product/school-fees") },
      { label: "Car insurance for visitors", href: qic("car-visitors") },
      { label: "Education", href: qic("education-insurance") },
      { label: "Retirement", href: qic("retirement-insurance") },
      { label: "Gadget insurance", href: qic("product/gadget-insurance") },
      { label: "Bill protect", href: qic("product/bill-protect") },
    ],
  },
  {
    title: "Claims",
    links: [
      { label: "Motor claims", href: qic("claims/motor") },
      { label: "Travel claims", href: qic("insurance-claim/travel") },
      { label: "Home claims", href: qic("claims/home-claim") },
      { label: "Boat & yacht claims", href: qic("claims/boat-claim") },
      { label: "Personal accident claims", href: qic("claims/pab-claim") },
      { label: "Track a claim", href: qic("claims/track") },
      external("https://www.auction.qic-insured.com/Auction/Home"),
    ].map(link =>
      link.label.startsWith("http")
        ? { ...link, label: "Salvage auction" }
        : link
    ),
  },
  {
    title: "Support",
    links: [
      { label: "Installment payment", href: qic("installment") },
      { label: "Insurance renewal", href: qic("insurance-renewal") },
      { label: "Feedback", href: qic("feedback") },
      { label: "Complaints", href: qic("complaint") },
      { label: "Sitemap", href: qic("sitemap") },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About QIC", href: qic("about") },
      { label: "Contact us", href: CONTACTS_URL },
      { label: "Blog", href: qic("blog") },
      {
        label: "Data privacy notice",
        href: `${QIC_ORIGIN}/pdf/QIC_Data_Privacy_Notice.pdf`,
        external: true,
      },
      { label: "Policy wordings", href: qic("wordings") },
      {
        label: "Fraud awareness",
        href: "https://qic-group.com/insurance/fraud-awareness/",
        external: true,
      },
      { label: "QIC Market", href: qic("market") },
      { label: "Coins", href: qic("coins") },
      { label: "Events", href: qic("travel/experiences") },
    ],
  },
  {
    title: "Login",
    links: [
      { label: "Customers", href: qic("account/login") },
      {
        label: "Employees",
        href: "https://www.qic-insured.com/QIC/Anoud/PortalLogin.do?usertype=Employee&request_locale=en",
        external: true,
      },
      {
        label: "Brokers & agents",
        href: "https://www.qic-insured.com/QIC/Anoud/PortalLogin.do?usertype=Agent&request_locale=en",
        external: true,
      },
      {
        label: "Workshops",
        href: "https://www.qic-insured.com/QIC/Anoud/PortalLogin.do?usertype=Garage&request_locale=en",
        external: true,
      },
    ],
  },
];

const seoLinks: FooterLink[] = [
  { label: "Third party liability", href: qic("car-insurance/tpl") },
  { label: "Comprehensive", href: qic("car-insurance/comprehensive") },
  { label: "GCC car insurance", href: qic("car/gcc-insurance") },
  {
    label: "Schengen travel insurance",
    href: qic("schengen-travel-insurance"),
  },
  { label: "Toyota car insurance", href: qic("car/toyota-insurance") },
  {
    label: "Georgia travel insurance",
    href: qic("product/georgia-travel-insurance"),
  },
  {
    label: "Turkey travel insurance",
    href: qic("product/turkey-travel-insurance"),
  },
  { label: "USA travel insurance", href: qic("product/usa-travel-insurance") },
  { label: "UK travel insurance", href: qic("product/uk-travel-insurance") },
  {
    label: "Thailand travel insurance",
    href: qic("product/thailand-travel-insurance"),
  },
  {
    label: "Philippines travel insurance",
    href: qic("product/philippines-travel-insurance"),
  },
  {
    label: "India travel insurance",
    href: qic("product/india-travel-insurance"),
  },
  { label: "Hyundai car insurance", href: qic("car/hyundai-insurance") },
  { label: "BMW car insurance", href: qic("car/bmw-insurance") },
  {
    label: "Saudi Arabia travel insurance",
    href: qic("product/saudi-arabia-travel-insurance"),
  },
];

const supportMenus: SupportMenuProps[] = [
  {
    label: "General questions",
    links: [
      { label: "Contact us", href: CONTACTS_URL },
      { label: "Feedback", href: qic("feedback") },
      { label: "Complaints", href: COMPLAINTS_URL },
    ],
  },
  {
    label: "Mandatory health insurance",
    links: [
      { label: "Visitors", href: qic("visitors") },
      {
        label: "Life & health protection",
        href: qic("life-health-protection"),
      },
      { label: "Contact us", href: CONTACTS_URL },
    ],
  },
];

function ArrowDownIcon() {
  return (
    <svg aria-hidden="true" className="qic-footer__chevron" viewBox="0 0 24 24">
      <path
        d="m5.3 8.3 6.7 6.7 6.7-6.7"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function WhatsAppIcon({ small = false }: { small?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={
        small
          ? "qic-contact__icon qic-contact__icon--small"
          : "qic-footer__social-icon"
      }
      viewBox="0 0 24 24"
    >
      <path
        d="M2 22 3.4 17A9.9 9.9 0 1 1 7 20.6L2 22Zm5.2-4.1.7.4a7.9 7.9 0 1 0-2.2-2.2l.4.7-.7 2.4 2.4-.7Zm1.2-10c.2 0 .4 0 .5.1.2.1.3.4.4.6l.7 1.6c.1.2.1.4 0 .6l-.8 1c.4.7 1.1 1.5 1.9 2 .3.2.7.4 1.1.5l.9-1.1c.1-.2.4-.3.6-.2l1.8.8c.2.1.3.3.3.5 0 .5-.1 1-.4 1.3-.4.5-1 .7-1.7.7-1.2 0-2.8-.7-4.3-2-1.4-1.2-2.3-2.7-2.6-3.8-.2-.8-.1-1.5.2-2 .3-.5.8-.7 1.4-.7Z"
        fill="currentColor"
      />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg aria-hidden="true" className="qic-contact__icon" viewBox="0 0 24 24">
      <path
        d="M7.1 3h2.2l1.2 4.1-1.9 1.4a14.6 14.6 0 0 0 7 7l1.4-1.9 4.1 1.2V17c0 2.2-1.8 4-4 4C10.4 21 3 13.6 3 4.9 3 3.8 3.9 3 5 3h2.1Z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M14 2a8 8 0 0 1 8 8M14 5a5 5 0 0 1 5 5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg aria-hidden="true" className="qic-contact__icon" viewBox="0 0 24 24">
      <path
        d="M3 6.5 9 4l6 3 6-2.5V18l-6 2.5-6-3L3 20V6.5Z"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M9 4v13.5M15 7v13.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M12 2.5a3 3 0 0 0-3 3c0 2.2 3 5 3 5s3-2.8 3-5a3 3 0 0 0-3-3Z"
        fill="currentColor"
      />
      <circle cx="12" cy="5.5" r="1" fill="white" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg aria-hidden="true" className="qic-contact__clock" viewBox="0 0 20 20">
      <circle
        cx="10"
        cy="10"
        r="8.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M10 5.1v5l3.1 1.6"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function FooterSocialIcon({ type }: { type: "instagram" | "facebook" | "x" }) {
  if (type === "instagram") {
    return (
      <svg
        aria-hidden="true"
        className="qic-footer__social-icon"
        viewBox="0 0 24 24"
      >
        <rect
          fill="none"
          height="16"
          rx="4"
          stroke="currentColor"
          strokeWidth="1.8"
          width="16"
          x="4"
          y="4"
        />
        <circle
          cx="12"
          cy="12"
          fill="none"
          r="3.6"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <circle cx="17.4" cy="6.7" fill="currentColor" r="1" />
      </svg>
    );
  }
  if (type === "facebook") {
    return (
      <svg
        aria-hidden="true"
        className="qic-footer__social-icon"
        viewBox="0 0 24 24"
      >
        <path
          d="M14 21v-8h2.8l.4-3H14V8.1c0-.9.3-1.5 1.6-1.5h1.7V4a22 22 0 0 0-2.5-.1C12.3 3.9 10 5.4 10 8.2V10H7.5v3H10v8h4Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      className="qic-footer__social-icon"
      viewBox="0 0 24 24"
    >
      <path
        d="m4 4 6.2 8.3L4.2 20h2.2l4.8-5.5 4.2 5.5h4.6l-6.5-8.7L19.8 4h-2.2l-4.4 5-3.8-5H4Zm3.2 1.7h1.9l8 12.6h-1.9l-8-12.6Z"
        fill="currentColor"
      />
    </svg>
  );
}

function SupportMenu({ label, links }: SupportMenuProps) {
  return (
    <details className="qic-footer__support-menu">
      <summary className="qic-footer__support-summary">
        <span>{label}</span>
        <ArrowDownIcon />
      </summary>
      <div className="qic-footer__support-popover">
        {links.map(link => (
          <a
            key={link.label}
            href={link.href}
            target={link.external ? "_blank" : undefined}
            rel={link.external ? "noreferrer" : undefined}
          >
            {link.label}
          </a>
        ))}
      </div>
    </details>
  );
}

function FooterLinkList({ link }: { link: FooterLink }) {
  return (
    <a
      href={link.href}
      target={link.external ? "_blank" : undefined}
      rel={link.external ? "noreferrer" : undefined}
    >
      {link.label}
    </a>
  );
}

export default function QicFooter() {
  const [callbackOpen, setCallbackOpen] = useState(false);
  const callbackDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = callbackDialogRef.current;
    if (!dialog) return;
    if (callbackOpen && !dialog.open) dialog.showModal();
    if (!callbackOpen && dialog.open) dialog.close();
  }, [callbackOpen]);

  return (
    <div className="qic-footer__lower-homepage">
      <section
        id="get-in-touch"
        className="qic-contact"
        aria-labelledby="qic-contact-title"
      >
        <div className="qic-contact__container">
          <h2 id="qic-contact-title">Get in touch</h2>
          <div className="qic-contact__grid">
            <article className="qic-contact__card">
              <img src={image("git1.C33iuq0K.png")} alt="" loading="lazy" />
              <div className="qic-contact__card-content">
                <h3>Chat on WhatsApp</h3>
                <p>
                  <ClockIcon />
                  Daily 7 am to 8 pm
                </p>
                <a
                  className="qic-contact__button qic-contact__button--outline"
                  href="https://api.whatsapp.com/send/?phone=97433524252&text&app_absent=0"
                  target="_blank"
                  rel="noreferrer"
                >
                  <WhatsAppIcon small />
                  Chat on WhatsApp
                </a>
              </div>
            </article>
            <article className="qic-contact__card">
              <img src={image("git2.BtHiwa2x.png")} alt="" loading="lazy" />
              <div className="qic-contact__card-content">
                <h3>Call or request callback</h3>
                <p>
                  <ClockIcon />
                  Daily 7 am to 8 pm
                </p>
                <div className="qic-contact__button-row">
                  <a
                    className="qic-contact__button qic-contact__button--outline"
                    href="tel:8000742"
                  >
                    <PhoneIcon />
                    <span dir="ltr">8 000 742</span>
                  </a>
                  <button
                    className="qic-contact__button qic-contact__button--ghost"
                    type="button"
                    onClick={() => setCallbackOpen(true)}
                  >
                    Call me back
                  </button>
                </div>
              </div>
            </article>
            <article className="qic-contact__card">
              <img src={image("git3.DuyhW6FD.png")} alt="" loading="lazy" />
              <div className="qic-contact__card-content">
                <h3>Visit branch</h3>
                <p>Get in-person help at our branches</p>
                <a
                  className="qic-contact__button qic-contact__button--outline"
                  href={CONTACTS_URL}
                >
                  <MapIcon />
                  See locations
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="qic-security" aria-labelledby="qic-security-title">
        <div className="qic-security__container">
          <div className="qic-security__panel">
            <div className="qic-security__content">
              <h2 id="qic-security-title">
                Protecting your info is our priority
              </h2>
              <p>
                When we need to discuss your insurance with you, we usually
                contact you via email or by phone. If you get a suspicious
                message or a call, <a href={COMPLAINTS_URL}>report it</a>, and
                we’ll take care of the rest
              </p>
              <div className="qic-security__items">
                <div className="qic-security__item">
                  <h3>
                    <span aria-hidden="true">✉</span>General email senders
                  </h3>
                  <p>qic.online, qic.com.qa, or qicgroup.com.qa</p>
                </div>
                <div className="qic-security__item">
                  <h3>
                    <span aria-hidden="true">◉</span>Hotline
                  </h3>
                  <a href="tel:8000742" dir="ltr">
                    8 000 742
                  </a>
                </div>
              </div>
            </div>
            <img
              className="qic-security__image"
              src={image("qic-domain.DNLhe38W.png")}
              alt=""
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <footer className="qic-footer" aria-label="QIC footer">
        <div className="qic-footer__container">
          <div className="qic-footer__wrapper">
            <div className="qic-footer__contact">
              <div className="qic-footer__contact-column">
                <div className="qic-footer__support">
                  <h2>Support</h2>
                  <div className="qic-footer__support-actions">
                    {supportMenus.map(menu => (
                      <SupportMenu key={menu.label} {...menu} />
                    ))}
                  </div>
                </div>
              </div>
              <div
                className="qic-footer__contact-social"
                aria-label="QIC social links"
              >
                <a
                  className="qic-footer__social"
                  href="https://instagram.com/qic_online"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                >
                  <FooterSocialIcon type="instagram" />
                </a>
                <a
                  className="qic-footer__social"
                  href="http://facebook.com/qic.online"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                >
                  <FooterSocialIcon type="facebook" />
                </a>
                <a
                  className="qic-footer__social"
                  href="https://twitter.com/qic_online"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="X"
                >
                  <FooterSocialIcon type="x" />
                </a>
              </div>
            </div>

            <div className="qic-footer__links">
              {footerColumns.map(column => (
                <div className="qic-footer__links-item" key={column.title}>
                  <h3>{column.title}</h3>
                  <ul>
                    {column.links.map(link => (
                      <li key={link.label}>
                        <FooterLinkList link={link} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="qic-footer__qr">
                <div className="qic-footer__qr-left">
                  <img
                    className="qic-footer__qr-app"
                    src={image("qd-logo-2.eCmxvcyG.png")}
                    alt="QIC app"
                    loading="lazy"
                  />
                  <img
                    className="qic-footer__qr-code"
                    src={QR_CODE_DATA_URI}
                    alt="Scan to download the QIC app"
                  />
                  <div>
                    <h3>Get QIC App</h3>
                    <p className="qic-footer__qr-title-desktop">
                      Access your car policy wherever you want. Scan QR code to
                      download
                    </p>
                    <p className="qic-footer__qr-title-mobile">
                      Access your car policy wherever you want
                    </p>
                  </div>
                </div>
                <a
                  className="qic-footer__qr-learn-more"
                  href="https://app.adjust.com/1etj0rer?deep_link=qatardrive%3A%2F%2Fmain&campaign=footer"
                  target="_blank"
                  rel="noreferrer"
                >
                  Go to store
                </a>
              </div>
            </div>

            <div className="qic-footer__bottom">
              <div className="qic-footer__bottom-right">
                <div className="qic-footer__seo-links">
                  {seoLinks.map(link => (
                    <FooterLinkList key={link.label} link={link} />
                  ))}
                </div>
                <p className="qic-footer__copy">
                  Copyright © All rights reserved QIC Group.{" "}
                  <span>
                    Regulated by{" "}
                    <a
                      href="https://www.qcb.gov.qa/en/pages/default.aspx"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Qatar Central Bank
                    </a>
                    .
                  </span>{" "}
                  License No. IC./ISC/02/1964 | C.R. No. 20
                </p>
                <p className="qic-footer__captcha">
                  This site is protected by reCAPTCHA and the Google{" "}
                  <a
                    href="https://www.google.com/intl/en/policies/privacy/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Privacy Notice
                  </a>{" "}
                  and{" "}
                  <a
                    href="https://policies.google.com/terms?hl=en"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Terms of Service
                  </a>{" "}
                  apply
                </p>
              </div>
              <div className="qic-footer__badge">
                Made with love by{" "}
                <a href="https://qic.digital/" target="_blank" rel="noreferrer">
                  QIC Digital Hub
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>

      <dialog
        ref={callbackDialogRef}
        className="qic-footer__dialog"
        onCancel={() => setCallbackOpen(false)}
        onClose={() => setCallbackOpen(false)}
        aria-labelledby="qic-callback-title"
      >
        <div className="qic-footer__dialog-card">
          <button
            className="qic-footer__dialog-close"
            type="button"
            onClick={() => setCallbackOpen(false)}
            aria-label="Close callback dialog"
          >
            ×
          </button>
          <h2 id="qic-callback-title">Request a callback</h2>
          <p>
            Contact QIC directly to request a callback. This page does not
            collect or submit private information.
          </p>
          <a
            className="qic-footer__dialog-action"
            href={CONTACTS_URL}
            target="_blank"
            rel="noreferrer"
          >
            Contact QIC
          </a>
        </div>
      </dialog>
    </div>
  );
}
