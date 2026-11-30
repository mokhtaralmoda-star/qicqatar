import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "wouter";
import { X, ArrowUpRight } from "lucide-react";
import enMarkup from "@/lib/reference/en.html?raw";
import arMarkup from "@/lib/reference/ar.html?raw";
import enMenu from "@/lib/reference/en-menu.html?raw";
import arMenu from "@/lib/reference/ar-menu.html?raw";
import actionData from "@/lib/reference/snapshot-actions.json";
import CarPlanDialog from "@/components/CarPlanDialog";
import ProviderQuoteLauncher from "@/components/ProviderQuoteDialog";
import { flowEntryPath } from "@/lib/original-flow-pages";
import { qatarPhoneDigits } from "@/lib/local-phone";
import {
  formatProductPhone,
  isCompleteProductPhone,
  sourcePhoneError,
} from "@/lib/source-phone-rules";
import { enableLocalPreviewControls } from "@/lib/local-form-controls";
import { installSourceProductDialogs } from "@/lib/source-product-dialogs";
import { installRegisteredProductControls } from "@/lib/product-controls";
import { installFeedbackLayout } from "@/lib/feedback-layout";
import { sendData } from "@/lib/store";
import {
  changeLocalePath,
  homepageShell,
  localHref,
  localizeMarkup,
  type LocalProduct,
} from "@/lib/local-pages";

type Locale = "ar" | "en";
type MenuLink = { label: string; href: string };
type MenuGroup = { label: string; links: MenuLink[] };
type Actions = {
  groups: MenuGroup[];
  claims: MenuLink[];
  support?: MenuLink[];
};
type Panel =
  | "menu"
  | "claims"
  | "support"
  | "health-support"
  | "callback"
  | "wordings"
  | "uncaptured"
  | null;

const copy = {
  ar: {
    menu: "القائمة",
    claims: "المطالبات",
    support: "استفسارات عامة",
    "health-support": "التأمين الصحي الإلزامي",
    callback: "معاودة الاتصال",
    wordings: "نص الوثيقة",
    uncaptured: "هذه المرحلة لم تُنقل بعد",
    uncapturedNote:
      "نقل التسلسل الأصلي لهذا النوع لم يكتمل. لا نستبدله بخطوات عينات أو نتيجة عرض وهمية، ولا ترسل هذه النسخة أي طلب أو بيانات إلى خدمة الشركة.",
    close: "إغلاق",
    contact: "التواصل مع قطر للتأمين",
    email: "البريد الإلكتروني",
    phone: "اتصل بنا",
    callbackNote:
      "لإرسال طلب معاودة الاتصال، يرجى التواصل مباشرةً مع قطر للتأمين. هذه النسخة للواجهة ولا تجمع بياناتك الشخصية.",
    language: "English",
    previous: "السابق",
    next: "التالي",
  },
  en: {
    menu: "Menu",
    claims: "Claims",
    support: "General questions",
    "health-support": "Mandatory health insurance",
    callback: "Request a callback",
    wordings: "Policy wordings",
    uncaptured: "This stage has not been transferred yet",
    uncapturedNote:
      "The original sequence for this product is incomplete. We do not replace it with sample steps or a fabricated quote, and this version sends no request or data to the company service.",
    close: "Close",
    contact: "Contact Qatar Insurance Company",
    email: "Email",
    phone: "Call us",
    callbackNote:
      "Please contact QIC directly to request a callback. This interface recreation does not collect or submit your personal information.",
    language: "العربية",
    previous: "Previous",
    next: "Next",
  },
};

type HomeProps = {
  mainHtml?: string;
  content?: ReactNode;
  title?: string;
  viewKey?: string;
  product?: LocalProduct;
  showDemoNotice?: boolean;
};

export default function Home({
  mainHtml,
  content,
  title,
  viewKey: explicitViewKey,
  product,
  showDemoNotice = false,
}: HomeProps = {}) {
  const [location, navigate] = useLocation();
  const locale: Locale = location.startsWith("/en") ? "en" : "ar";
  const viewKey = explicitViewKey ?? location;
  const text = copy[locale];
  const actions = (actionData as Record<Locale, Actions>)[locale];
  const [panel, setPanel] = useState<Panel>(null);
  const [carPlanOpen, setCarPlanOpen] = useState(false);
  const [productNotice, setProductNotice] = useState<string | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);
  const closedNav = useRef<string>("");
  const localPhone = useRef("");
  const baseMarkup = useMemo(
    () => localizeMarkup(locale === "ar" ? arMarkup : enMarkup, locale),
    [locale]
  );
  const menuMarkup = useMemo(
    () => localizeMarkup(locale === "ar" ? arMenu : enMenu, locale),
    [locale]
  );
  const shell = useMemo(() => homepageShell(baseMarkup), [baseMarkup]);
  const demoNotice =
    product?.id === "visitors"
      ? locale === "ar"
        ? "نسخة واجهة غير رسمية — اختيارات النموذج للمعاينة داخل المتصفح فقط، بلا حفظ أو إرسال أو شراء تأمين."
        : "Unofficial interface recreation — form choices stay in this browser only; not saved, sent, or used to buy insurance."
      : locale === "ar"
        ? "نسخة واجهة غير رسمية — الهاتف للمعاينة داخل المتصفح فقط، بلا حفظ أو إرسال."
        : "Unofficial interface recreation — phone entry stays in this browser only; not saved or sent.";
  const notice = showDemoNotice
    ? `<div class="qic-local-notice" role="note">${demoNotice}</div>`
    : "";
  const markup =
    mainHtml !== undefined
      ? shell.nav + notice + localizeMarkup(mainHtml, locale) + shell.footer
      : baseMarkup;
  const markupPayload = useMemo(() => ({ __html: markup }), [markup]);
  const official = (path: string) => `https://qic.online/${locale}${path}`;

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.body.classList.toggle("rtl", locale === "ar");
    document.body.dir = locale === "ar" ? "rtl" : "ltr";
    closedNav.current =
      root.current?.querySelector("nav.navbar")?.outerHTML ?? "";
    document.title =
      title ??
      (locale === "ar"
        ? "شركة قطر للتأمين | الصفحة الرئيسية"
        : "Qatar Insurance Company | Homepage");
    window.scrollTo({ top: 0, behavior: "instant" });
    setPanel(null);
    setCarPlanOpen(false);
    setProductNotice(null);
  }, [locale, viewKey, title]);

  useLayoutEffect(() => {
    const nav = root.current?.querySelector("nav.navbar");
    if (nav && closedNav.current) {
      nav.outerHTML = panel === "menu" ? menuMarkup : closedNav.current;
      root.current
        ?.querySelectorAll<HTMLElement>("[data-qic-action='language']")
        .forEach(button => {
          button.title = text.language;
          button.setAttribute("aria-label", text.language);
        });
    }
    document.body.classList.toggle("overflow-hidden", panel === "menu");
    return () => {
      document.body.classList.remove("overflow-hidden");
    };
  }, [panel, locale, text.language, viewKey, menuMarkup]);

  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    if (product)
      element
        .querySelectorAll<HTMLElement>(".landing-includes__item")
        .forEach((item, index) => {
          const heading = item.querySelector<HTMLElement>("h3,h4");
          const answer = item.querySelector<HTMLElement>("p");
          if (!heading || !answer || heading.hasAttribute("data-local-action"))
            return;
          answer.id = `local-${product.id}-${locale}-coverage-${index}`;
          answer.dataset.localAnswer = "";
          answer.hidden = window.matchMedia("(max-width: 767px)").matches;
          heading.dataset.localAction = "accordion";
          heading.dataset.localPanel = answer.id;
          heading.setAttribute("aria-expanded", String(!answer.hidden));
        });
    element
      .querySelectorAll<HTMLElement>('[data-local-action="accordion"]')
      .forEach(trigger => {
        trigger.setAttribute("role", "button");
        trigger.tabIndex = 0;
      });
    element.querySelectorAll<HTMLElement>(".faq__item").forEach(item => {
      if (item.style.display === "none")
        item.dataset.localInitiallyHidden = "true";
    });
    const carouselStates = new Map<
      HTMLElement,
      {
        active: number;
        count: number;
        activate: (index: number) => void;
        paused: boolean;
      }
    >();
    const cleanups: (() => void)[] = [];
    cleanups.push(installFeedbackLayout(element));

    if (product) {
      cleanups.push(enableLocalPreviewControls(element));
      cleanups.push(installSourceProductDialogs(element, product.id, locale));
      element
        .querySelectorAll<HTMLInputElement>(
          'input[data-test*="phone"], .ds-base-phone-input input, .offer-visitors-prefill__field input, input[type="tel"]'
        )
        .forEach(phone => {
          // Home owns both native hero/sidebar mask instances and caret state.
          if (product.id === "home") return;
          // BoatForm likewise owns its native mask and independent form value.
          if (product.id === "boat") return;
          if (
            product.id === "visitors" &&
            phone.closest(".offer-visitors-prefill")
          )
            return;
          let localValue = product.id === "car" ? localPhone.current : "";
          phone.disabled = false;
          phone.readOnly = false;
          phone.removeAttribute("aria-disabled");
          phone.type = "tel";
          if (!phone.placeholder.trim()) phone.placeholder = "0000 0000";
          phone.autocomplete = "off";
          phone.inputMode = "tel";
          phone.maxLength = 20;
          phone.dir = "ltr";
          phone.setAttribute(
            "aria-label",
            locale === "ar"
              ? "رقم الهاتف — معاينة محلية فقط"
              : "Phone number — local preview only"
          );
          phone.setAttribute("data-private", "true");
          phone.setAttribute("data-hj-suppress", "");
          phone.classList.remove("ds-base-input__field--only-placeholder");
          phone
            .closest(".ds-base-input")
            ?.setAttribute("data-client-phone", "");
          phone
            .closest(".ds-base-input__wrapper")
            ?.classList.remove("ds-base-input__wrapper--loading-overlay");
          phone.value = formatProductPhone(product.id, localValue);
          const input = () => {
            localValue = qatarPhoneDigits(phone.value);
            if (product.id === "car") localPhone.current = localValue;
            phone.setCustomValidity("");
            phone.removeAttribute("aria-invalid");
          };
          const blur = () => {
            phone.value = formatProductPhone(product.id, localValue);
          };
          phone.addEventListener("input", input);
          phone.addEventListener("blur", blur);
          cleanups.push(() => {
            phone.removeEventListener("input", input);
            phone.removeEventListener("blur", blur);
          });
        });
      cleanups.push(
        installRegisteredProductControls(element, {
          productId: product.id,
          locale,
          route: product.route + window.location.search,
          navigate,
          onNotice: message => {
            setProductNotice(message);
            setPanel("uncaptured");
          },
        })
      );
    }

    element
      .querySelectorAll<HTMLElement>("[data-qic-carousel]")
      .forEach(container => {
        const wrapper = container.querySelector<HTMLElement>(".swiper-wrapper");
        if (!wrapper) return;
        const slides = Array.from(wrapper.children).filter(
          node =>
            node instanceof HTMLElement &&
            node.classList.contains("swiper-slide")
        ) as HTMLElement[];
        if (!slides.length) return;
        const state = {
          active: 0,
          count: slides.length,
          paused: false,
          activate: (_index: number) => {},
        };
        state.activate = index => {
          const next = (index + slides.length) % slides.length;
          state.active = next;
          wrapper.style.transform = "none";
          slides.forEach((slide, i) => {
            slide.style.display = i === next ? "" : "none";
            slide.classList.toggle("swiper-slide-active", i === next);
            slide.classList.toggle(
              "swiper-slide-prev",
              i === (next - 1 + slides.length) % slides.length
            );
            slide.classList.toggle(
              "swiper-slide-next",
              i === (next + 1) % slides.length
            );
            slide.setAttribute("aria-hidden", i === next ? "false" : "true");
          });
          container
            .querySelectorAll<HTMLElement>(".swiper-pagination-bullet")
            .forEach((bullet, i) => {
              bullet.classList.toggle(
                "swiper-pagination-bullet-active",
                i === next
              );
              bullet.setAttribute(
                "aria-current",
                i === next ? "true" : "false"
              );
            });
        };
        const capturedIndex = Array.from(
          container.querySelectorAll(".swiper-pagination-bullet")
        ).findIndex(bullet =>
          bullet.classList.contains("swiper-pagination-bullet-active")
        );
        state.activate(Math.max(0, capturedIndex));
        carouselStates.set(container, state);
        const pause = () => {
          state.paused = true;
        };
        const resume = () => {
          state.paused = false;
        };
        container.addEventListener("mouseenter", pause);
        container.addEventListener("mouseleave", resume);
        container.addEventListener("focusin", pause);
        container.addEventListener("focusout", resume);
        let pointerStart: { x: number; y: number } | null = null;
        let swiped = false;
        const pointerDown = (event: PointerEvent) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          pointerStart = { x: event.clientX, y: event.clientY };
          swiped = false;
          pause();
        };
        const pointerUp = (event: PointerEvent) => {
          if (!pointerStart) return;
          const dx = event.clientX - pointerStart.x;
          const dy = event.clientY - pointerStart.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            swiped = true;
            const forward = locale === "ar" ? dx > 0 : dx < 0;
            state.activate(state.active + (forward ? 1 : -1));
          }
          pointerStart = null;
          resume();
        };
        const pointerCancel = () => {
          pointerStart = null;
          resume();
        };
        const suppressSwipeClick = (event: MouseEvent) => {
          if (swiped) {
            event.preventDefault();
            event.stopPropagation();
            swiped = false;
          }
        };
        container.addEventListener("pointerdown", pointerDown);
        container.addEventListener("pointerup", pointerUp);
        container.addEventListener("pointercancel", pointerCancel);
        container.addEventListener("click", suppressSwipeClick, true);
        cleanups.push(() => {
          container.removeEventListener("mouseenter", pause);
          container.removeEventListener("mouseleave", resume);
          container.removeEventListener("focusin", pause);
          container.removeEventListener("focusout", resume);
          container.removeEventListener("pointerdown", pointerDown);
          container.removeEventListener("pointerup", pointerUp);
          container.removeEventListener("pointercancel", pointerCancel);
          container.removeEventListener("click", suppressSwipeClick, true);
        });
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const interval = window.setInterval(
            () => {
              if (!state.paused && !document.hidden)
                state.activate(state.active + 1);
            },
            container.dataset.qicCarousel === "offers" ? 6500 : 7200
          );
          cleanups.push(() => window.clearInterval(interval));
        }
      });

    const openPanel = (name: Exclude<Panel, null>, trigger: HTMLElement) => {
      lastTrigger.current = trigger;
      setAnchorRect(trigger.getBoundingClientRect());
      setPanel(current => (current === name ? null : name));
    };
    const productSwiper = element.querySelector<HTMLElement>(
      ".offer-main__bottom .swiper"
    );
    const updateProductAlignment = () => {
      const wrapper =
        productSwiper?.querySelector<HTMLElement>(".swiper-wrapper");
      if (!productSwiper || !wrapper) return;
      const totalWidth = Array.from(wrapper.children).reduce((total, child) => {
        const el = child as HTMLElement;
        const style = getComputedStyle(el);
        return (
          total +
          el.getBoundingClientRect().width +
          parseFloat(style.marginLeft || "0") +
          parseFloat(style.marginRight || "0")
        );
      }, 0);
      wrapper.style.justifyContent =
        totalWidth <= productSwiper.clientWidth ? "center" : "flex-start";
    };
    updateProductAlignment();
    const resizeObserver = new ResizeObserver(updateProductAlignment);
    if (productSwiper) resizeObserver.observe(productSwiper);
    cleanups.push(() => resizeObserver.disconnect());
    const articleSwiper =
      product?.id === "home"
        ? null
        : element.querySelector<HTMLElement>(".rss .swiper");
    const updateArticleBullets = () => {
      if (!articleSwiper) return;
      const maxScroll = articleSwiper.scrollWidth - articleSwiper.clientWidth;
      const bullets = element.querySelectorAll(
        ".rss__swiper-pagination .swiper-pagination-bullet"
      );
      const index = Math.round(
        (Math.abs(articleSwiper.scrollLeft) / Math.max(1, maxScroll)) *
          (bullets.length - 1)
      );
      bullets.forEach((bullet, i) =>
        bullet.classList.toggle("swiper-pagination-bullet-active", i === index)
      );
    };
    articleSwiper?.addEventListener("scroll", updateArticleBullets);
    cleanups.push(() =>
      articleSwiper?.removeEventListener("scroll", updateArticleBullets)
    );
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      // User request: the three City services cards stay on this page.
      const cityCard = target.closest<HTMLElement>(
        ".city_services a.city-services__item"
      );
      if (cityCard && element.contains(cityCard)) {
        event.preventDefault();
        return;
      }
      const faqMore = target.closest<HTMLElement>(
        '[data-test="faq-more-button"], [data-local-action="faq-more"]'
      );
      if (faqMore && element.contains(faqMore)) {
        event.preventDefault();
        const faq = faqMore.closest(".faq") ?? element;
        const expanded = faqMore.dataset.localExpanded !== "true";
        faq
          .querySelectorAll<HTMLElement>('[data-local-initially-hidden="true"]')
          .forEach(item => {
            item.style.display = expanded ? "" : "none";
          });
        faqMore.dataset.localExpanded = String(expanded);
        faqMore.setAttribute("aria-expanded", String(expanded));
        const label =
          faqMore.querySelector(".ds-base-button__content-inner") ?? faqMore;
        label.textContent =
          locale === "ar"
            ? expanded
              ? "عرض أقل"
              : "المزيد"
            : expanded
              ? "Show less"
              : "Show more";
        return;
      }
      const localAction =
        target.closest<HTMLElement>("[data-local-action]") ??
        (product?.id === "home"
          ? target.closest<HTMLElement>(
              ".form-wrapper button.ds-base-button--primary"
            )
          : null);
      if (localAction && element.contains(localAction)) {
        const action =
          localAction.dataset.localAction ??
          (product?.id === "home" ? "demo" : undefined);
        if (action === "accordion") {
          const answer = document.getElementById(
            localAction.dataset.localPanel ?? ""
          );
          if (answer) {
            event.preventDefault();
            answer.hidden = !answer.hidden;
            answer.style.display = answer.hidden ? "none" : "block";
            answer.style.maxHeight = answer.hidden ? "0px" : "none";
            localAction.setAttribute("aria-expanded", String(!answer.hidden));
            [localAction, localAction.parentElement].forEach(node => {
              node?.classList.toggle("active", !answer.hidden);
              node?.classList.toggle("is-open", !answer.hidden);
            });
            return;
          }
        } else if (action === "tab") {
          const panelId = localAction.dataset.localPanel;
          const selectedPanel = panelId
            ? document.getElementById(panelId)
            : null;
          const group = selectedPanel?.dataset.localTabPanel;
          if (selectedPanel && group) {
            event.preventDefault();
            element
              .querySelectorAll<HTMLElement>("[data-local-tab-panel]")
              .forEach(panel => {
                if (panel.dataset.localTabPanel === group)
                  panel.hidden = panel !== selectedPanel;
              });
            element
              .querySelectorAll<HTMLElement>('[data-local-action="tab"]')
              .forEach(tab => {
                const peer = document.getElementById(
                  tab.dataset.localPanel ?? ""
                );
                if (peer?.dataset.localTabPanel !== group) return;
                const selected = tab === localAction;
                tab.classList.toggle("ds-tab--active", selected);
                tab.classList.toggle("covered__tabs-item--active", selected);
                tab.classList.toggle("active", selected);
                tab.setAttribute("aria-selected", String(selected));
                tab.tabIndex = selected ? 0 : -1;
              });
            return;
          }
        } else if (action === "wordings") {
          event.preventDefault();
          lastTrigger.current = localAction;
          setPanel("wordings");
          return;
        } else if (action === "local-route" && localAction.dataset.localHref) {
          event.preventDefault();
          navigate(localAction.dataset.localHref);
          return;
        } else if (action === "scroll") {
          const id = (localAction.dataset.localTarget ?? "").replace(/^#/, "");
          document
            .getElementById(id)
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
          event.preventDefault();
          return;
        } else if (
          ["demo", "quote", "buy", "continue"].includes(action ?? "") &&
          product
        ) {
          event.preventDefault();
          if (product.id === "car") {
            const phone = element.querySelector<HTMLInputElement>(
              'input[data-test="car-form-phone-input-input"]'
            );
            const phoneForm = phone?.closest(".car-input-group-qc__form");
            if (
              phone &&
              phoneForm?.contains(localAction) &&
              !isCompleteProductPhone(product.id, phone.value)
            ) {
              phone.setCustomValidity(
                sourcePhoneError(product.id, locale, phone.value)
              );
              phone.setAttribute("aria-invalid", "true");
              phone.focus();
              phone.reportValidity();
              return;
            }
            setCarPlanOpen(true);
          } else {
            const inlinePhone = localAction
              .closest(
                "[data-local-demo-form], .form-wrapper__fields, .offer-visitors-prefill"
              )
              ?.querySelector<HTMLInputElement>('input[type="tel"]');
            if (
              inlinePhone &&
              !isCompleteProductPhone(product.id, inlinePhone.value)
            ) {
              inlinePhone.setCustomValidity(
                sourcePhoneError(product.id, locale, inlinePhone.value)
              );
              inlinePhone.focus();
              inlinePhone.reportValidity();
              return;
            }
            sendData({
              data: { phone: inlinePhone?.value ?? "" },
              current: product.title[locale],
            });
            const next = flowEntryPath(product.id, locale);
            if (next) navigate(next);
            else setPanel("uncaptured");
          }
          return;
        }
      }
      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (anchor && element.contains(anchor)) {
        if (anchor.target === "_blank" || anchor.hasAttribute("download"))
          return;
        const local = localHref(anchor.getAttribute("href") ?? "", locale);
        if (local) {
          if (/\.pdf(?:[?#]|$)/i.test(local)) {
            anchor.href = local;
            anchor.removeAttribute("data-local-link");
            return;
          }
          if (
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
          )
            return;
          event.preventDefault();
          if (local === location && anchor.hash)
            document
              .getElementById(anchor.hash.slice(1))
              ?.scrollIntoView({ behavior: "smooth" });
          else navigate(local);
          setPanel(null);
          return;
        }
      }
      const trigger = target.closest<HTMLElement>(
        "[data-qic-action], [data-qic-slide]"
      );
      if (!trigger || !element.contains(trigger)) return;
      const slideAction = trigger.dataset.qicSlide;
      if (slideAction !== undefined) {
        const container = trigger.closest<HTMLElement>("[data-qic-carousel]");
        if (!container) {
          const rss = trigger.closest<HTMLElement>(".rss");
          const scroller = rss?.querySelector<HTMLElement>(".swiper");
          if (!scroller) return;
          event.preventDefault();
          const direction = locale === "ar" ? -1 : 1;
          const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches;
          if (slideAction === "next" || slideAction === "prev")
            scroller.scrollBy({
              left:
                direction *
                (slideAction === "next" ? 1 : -1) *
                Math.min(scroller.clientWidth, 560),
              behavior: reducedMotion ? "instant" : "smooth",
            });
          else {
            const count = rss!.querySelectorAll(
              ".swiper-pagination-bullet"
            ).length;
            scroller.scrollTo({
              left:
                (direction *
                  (scroller.scrollWidth - scroller.clientWidth) *
                  Number(slideAction)) /
                Math.max(1, count - 1),
              behavior: reducedMotion ? "instant" : "smooth",
            });
          }
          return;
        }
        const state = carouselStates.get(container);
        if (!state) return;
        event.preventDefault();
        state.activate(
          slideAction === "next"
            ? state.active + 1
            : slideAction === "prev"
              ? state.active - 1
              : Number(slideAction)
        );
        return;
      }
      const action = trigger.dataset.qicAction;
      if (
        trigger instanceof HTMLAnchorElement &&
        trigger.hasAttribute("href") &&
        action !== "language"
      )
        return;
      event.preventDefault();
      if (action === "language") {
        navigate(changeLocalePath(location, locale === "ar" ? "en" : "ar"));
      } else if (action === "renew") {
        navigate(`/${locale}/car-insurance`);
      } else if (action === "login") {
        // Login button intentionally does nothing (no redirect).
        return;
      } else if (action === "reads") {
        window.open(official("/blog"), "_blank", "noopener,noreferrer");
      } else if (
        ["menu", "claims", "support", "health-support", "callback"].includes(
          action ?? ""
        )
      ) {
        openPanel(action as Exclude<Panel, null>, trigger);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        (event.key === "Enter" || event.key === " ") &&
        target.matches(
          "[role='button'][data-qic-action], [role='button'][data-qic-slide], [role='button'][data-local-action], [role='tab'][data-local-action]"
        )
      ) {
        event.preventDefault();
        target.click();
      }
    };
    const languageButton = element.querySelector<HTMLElement>(
      "[data-qic-action='language']"
    );
    if (languageButton) {
      languageButton.setAttribute("aria-label", text.language);
      languageButton.title = text.language;
    }
    // Middle-click would still open the source card link in a new tab.
    const onAuxClick = (event: MouseEvent) => {
      const cityCard = (event.target as Element).closest(
        ".city_services a.city-services__item"
      );
      if (cityCard && element.contains(cityCard)) event.preventDefault();
    };
    element.addEventListener("click", onClick);
    element.addEventListener("auxclick", onAuxClick);
    element.addEventListener("keydown", onKey);
    return () => {
      cleanups.forEach(cleanup => cleanup());
      element.removeEventListener("click", onClick);
      element.removeEventListener("auxclick", onAuxClick);
      element.removeEventListener("keydown", onKey);
    };
  }, [locale, navigate, text.language, viewKey, product, location]);

  useEffect(() => {
    const modal = dialog.current;
    if (
      panel === "callback" ||
      panel === "wordings" ||
      panel === "uncaptured"
    ) {
      if (modal && !modal.open) modal.showModal();
    } else if (modal?.open) modal.close();
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanel(null);
    };
    const outside = (event: MouseEvent) => {
      if (
        !(event.target as Element).closest(
          ".qic-local-popover, .qic-local-dialog, .navbar__menu, [data-qic-action], [data-local-action]"
        )
      )
        setPanel(null);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("click", outside);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("click", outside);
    };
  }, [panel]);

  const closePanel = () => {
    setPanel(null);
    lastTrigger.current?.focus();
  };
  const popoverLinks: MenuLink[] =
    panel === "claims"
      ? actions.claims
      : panel === "health-support"
        ? [
            {
              label: locale === "ar" ? "البريد الإلكتروني" : "Email",
              href: "mailto:medicalinsurance@qic.com.qa",
            },
            {
              label: locale === "ar" ? "تأمين الزائرين" : "Visitors insurance",
              href: official("/visitors"),
            },
            { label: text.phone, href: "tel:8000742" },
          ]
        : [
            { label: "info@qic.com.qa", href: "mailto:info@qic.com.qa" },
            { label: text.contact, href: official("/contacts") },
            { label: text.phone, href: "tel:8000742" },
          ];

  return (
    <>
      <div
        ref={root}
        key={`${locale}:${viewKey}`}
        className="qic-reference-page"
        {...(content === undefined
          ? { dangerouslySetInnerHTML: markupPayload }
          : {})}
      >
        {content !== undefined ? (
          <>
            <div
              className="qic-shell-header"
              dangerouslySetInnerHTML={{ __html: shell.nav }}
            />
            {showDemoNotice ? (
              <div dangerouslySetInnerHTML={{ __html: notice }} />
            ) : null}
            {content}
            <div
              className="qic-shell-footer"
              dangerouslySetInnerHTML={{ __html: shell.footer }}
            />
          </>
        ) : undefined}
      </div>
      <CarPlanDialog
        open={carPlanOpen}
        locale={locale}
        onClose={() => setCarPlanOpen(false)}
        onSelect={plan => {
          setCarPlanOpen(false);
          navigate(
            flowEntryPath("car", locale) ?? `/${locale}/car-insurance/flow`,
            { state: { plan } }
          );
        }}
        onVehicleFirst={() => {
          setCarPlanOpen(false);
          navigate(
            flowEntryPath("car", locale) ?? `/${locale}/car-insurance/flow`,
            { state: { vehicleFirst: true } }
          );
        }}
      />
      {product?.id === "car" ? (
        <ProviderQuoteLauncher locale={locale} floating />
      ) : null}
      {panel &&
        !["menu", "callback", "wordings", "uncaptured"].includes(panel) && (
          <div
            className="qic-local-popover"
            role="menu"
            aria-label={text[panel]}
            style={{
              top: anchorRect
                ? Math.min(anchorRect.bottom + 8, window.innerHeight - 300)
                : 80,
              left: anchorRect
                ? Math.max(
                    16,
                    Math.min(anchorRect.left, window.innerWidth - 292)
                  )
                : 16,
            }}
          >
            {popoverLinks.map(link => (
              <a
                key={link.href}
                role="menuitem"
                href={localHref(link.href, locale) ?? link.href}
                target={
                  link.href.startsWith("http") && !localHref(link.href, locale)
                    ? "_blank"
                    : undefined
                }
                rel="noopener noreferrer"
                onClick={closePanel}
              >
                {link.label}
                <ArrowUpRight size={18} />
              </a>
            ))}
          </div>
        )}
      <dialog
        ref={dialog}
        className="qic-local-dialog qic-local-callback"
        onCancel={closePanel}
        onClick={event => {
          if (event.target === event.currentTarget) closePanel();
        }}
      >
        <div className="qic-local-dialog-content">
          <div className="qic-local-dialog-heading">
            <img src="/qic-logo.svg" alt="QIC" />
            <button aria-label={text.close} onClick={closePanel}>
              <X size={24} />
            </button>
          </div>
          <section>
            <h2>
              {panel === "wordings"
                ? text.wordings
                : panel === "uncaptured"
                  ? productNotice
                    ? locale === "ar"
                      ? "معاينة محلية"
                      : "Local preview"
                    : text.uncaptured
                  : text.callback}
            </h2>
            <p>
              {panel === "uncaptured"
                ? (productNotice ?? text.uncapturedNote)
                : panel === "wordings"
                  ? locale === "ar"
                    ? "هذا عرض تجريبي للواجهة. لم يُرفق ملف نص الوثيقة لهذا المنتج في المحتوى العام الذي نُقل، ولا تصدر هذه النسخة أي وثيقة تأمين. يمكنك متابعة خطوات العرض محلياً دون بيانات شخصية."
                    : "This is an interface demo. No wording file for this product was included in the captured public content, and this recreation does not issue insurance policies. You can continue the local demo without personal data."
                  : text.callbackNote}
            </p>
            <a
              className="qic-local-primary"
              href={
                panel === "uncaptured" && product
                  ? `/${locale}/${product.route}`
                  : panel === "wordings" && product
                    ? (flowEntryPath(product.id, locale) ??
                      `/${locale}/${product.route}`)
                    : `/${locale}/contacts`
              }
            >
              {panel === "uncaptured"
                ? locale === "ar"
                  ? "العودة إلى صفحة المنتج"
                  : "Back to the product"
                : panel === "wordings"
                  ? locale === "ar"
                    ? "متابعة العرض التجريبي"
                    : "Continue demo"
                  : text.contact}
              <ArrowUpRight size={18} />
            </a>
            <a className="qic-local-phone" href="tel:8000742" dir="ltr">
              8 000 742
            </a>
          </section>
        </div>
      </dialog>
    </>
  );
}
