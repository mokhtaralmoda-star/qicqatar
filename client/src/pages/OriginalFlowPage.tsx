import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useLocation, useSearch } from "wouter";
import Home from "./Home";
import ProviderQuoteLauncher from "@/components/ProviderQuoteDialog";
import { qatarPhoneDigits } from "@/lib/local-phone";
import {
  formatProductPhone,
  isCompleteProductPhone,
  sourcePhoneError,
} from "@/lib/source-phone-rules";
import { enableLocalPreviewControls } from "@/lib/local-form-controls";
import { installCarVehicleControls } from "@/lib/car-vehicle-controls";
import { installCarMoreDetailsControls } from "@/lib/car-more-details-controls";
import { installCarDownstreamControls } from "@/lib/car-downstream-controls";
import { installCarPlansControls } from "@/lib/car-plans-controls";
import {
  clearCarQuoteState,
  getCarQuoteState,
  patchCarQuoteState,
} from "@/lib/car-quote-state";
import { installCarQuoteControls } from "@/lib/car-quote-controls";
import { installCarCalendarControls } from "@/lib/car-calendar-controls";
import { installCarCompletionControls } from "@/lib/car-completion-controls";
import { installObservedCarInsuredCompanyControls } from "@/lib/car-insured-observed-controls";
import { installCarQuoteErrorControls } from "@/lib/car-quote-error-controls";
import { carPreviewStageLinks } from "@/lib/car-preview-stage-links";
import { clearCarPublicVehicleSelection } from "@/lib/car-vehicle-state";
import { installRegisteredProductControls } from "@/lib/product-controls";
import { syncAccidentsFlowRoute } from "@/lib/product-controls/accidents-flow-session";
import { syncSchoolFlowRoute } from "@/lib/product-controls/school-flow-session";
import { syncAccidentsQuoteRoute } from "@/lib/product-controls/accidents-quote-context";
import { syncBoatTypeDisplayRoute } from "@/lib/product-controls/boat-type-display";
import { syncBoatDetailsRoute } from "@/lib/product-controls/boat-details-session";
import { boatDetailStep } from "@/lib/product-controls/boat-details-routes";
import { loadStyledPage } from "@/lib/styled-page-loader";
import { installFeedbackLayout } from "@/lib/feedback-layout";
import {
  installSchoolQuoteControls,
  installSchoolSummaryContext,
} from "@/lib/school-quote-controls";
import {
  captureForPath,
  capturedDisplayVariant,
  nextCapturedPath,
  previousCapturedPath,
  type OriginalFlowCapture,
} from "@/lib/original-flow-pages";
import { localHref, type LocalProduct, type Locale } from "@/lib/local-pages";
import "./original-flow-page.css";

const originalFlowHtml = import.meta.glob<string>(
  "../lib/original-flows/*/*.html",
  {
    query: "?raw",
    import: "default",
  }
);

type OriginalFlowPageProps = {
  product: LocalProduct;
  locale: Locale;
  path: string;
};

type LoadedFlow = {
  key: string;
  html: string;
  error: boolean;
};

const statusCopy = {
  ar: "Ù‡Ø°Ù‡ Ø§Ù„Ù…Ø±Ø­Ù„Ø© ØªØªØ·Ù„Ø¨ ØªØ­Ù‚Ù‚ Ø®Ø¯Ù…Ø© Ø§Ù„ØªØ£Ù…ÙŠÙ† Ø§Ù„Ø£ØµÙ„ÙŠØ©. Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ù…Ø­Ù„ÙŠØ© Ù„Ø§ ØªØ±Ø³Ù„ Ø±Ø³Ø§Ø¦Ù„ Ø£Ùˆ Ø¨ÙŠØ§Ù†Ø§ØªØ› ÙŠÙ„Ø²Ù… Ù…Ø±Ø¬Ø¹ Ù…Ø±Ø¦ÙŠ Ù„Ù„Ø®Ø·ÙˆØ§Øª Ø§Ù„ØªØ§Ù„ÙŠØ©.",
  en: "This stage requires verification by the original insurance service. This local version sends no messages or data; a visible reference is required for the next steps.",
};

const uncapturedCopy = {
  ar: "Ù„Ù… ÙŠÙÙ†Ù‚Ù„ Ø§Ù„ØªØ³Ù„Ø³Ù„ Ø§Ù„Ø£ØµÙ„ÙŠ Ø¨Ø¹Ø¯. Ù„Ø§ Ù†Ø¹Ø±Ø¶ Ù‡Ù†Ø§ Ø®Ø·ÙˆØ§Øª Ø¨Ø¯ÙŠÙ„Ø© Ø¹Ù„Ù‰ Ø£Ù†Ù‡Ø§ Ù…Ø·Ø§Ø¨Ù‚Ø©Ø› ÙŠÙ„Ø²Ù… Ù…Ø±Ø¬Ø¹ Ø§Ù„Ø´Ø§Ø´Ø§Øª Ø§Ù„ØªØ§Ù„ÙŠØ©.",
  en: "The original sequence has not been transferred yet. We do not present alternative steps here as a match; a reference for the following screens is required.",
};

const loadErrorCopy = {
  ar: "ØªØ¹Ø°Ù‘Ø± ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø´Ø§Ø´Ø© Ø§Ù„Ù…Ù†Ù‚ÙˆÙ„Ø©. Ù„Ø§ Ù†Ø¹Ø±Ø¶ Ù‡Ù†Ø§ Ø®Ø·ÙˆØ§Øª Ø¨Ø¯ÙŠÙ„Ø© Ø¹Ù„Ù‰ Ø£Ù†Ù‡Ø§ Ù…Ø·Ø§Ø¨Ù‚Ø©Ø› ÙŠÙ„Ø²Ù… Ù…Ø±Ø¬Ø¹ Ø§Ù„Ø´Ø§Ø´Ø© Ø§Ù„Ø£ØµÙ„ÙŠØ©.",
  en: "The transferred screen could not be loaded. We do not present alternative steps here as a match; a reference for the original screen is required.",
};

const unofficialCopy = {
  ar: "Ù†Ø³Ø®Ø© ØºÙŠØ± Ø±Ø³Ù…ÙŠØ©",
  en: "Unofficial local capture",
};

const recoveredCopy = {
  ar: "Ù†Ø³Ø®Ø© ØºÙŠØ± Ø±Ø³Ù…ÙŠØ© â€” Ù‚Ø§Ù„Ø¨ ÙˆØ§Ø¬Ù‡Ø© Ù…Ø³ØªØ¹Ø§Ø¯",
  en: "Unofficial recovered UI template",
};

const blockerLabel = {
  ar: "Ø­Ø¯ Ø§Ù„ÙˆØµÙˆÙ„:",
  en: "Blocker:",
};

function escapeHtml(value: string) {
  return value.replace(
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
}

function htmlKeyForCapture(capture: OriginalFlowCapture) {
  return `../lib/original-flows/${capture.htmlKey.replace(/^\/+/, "")}`;
}

function findFlowMain(root: HTMLElement, productId: string) {
  return (
    Array.from(
      root.querySelectorAll<HTMLElement>("main[data-original-flow-product]")
    ).find(main => main.dataset.originalFlowProduct === productId) ?? null
  );
}

function routeWithoutLocale(path: string) {
  const cleanPath = path.split(/[?#]/, 1)[0] ?? "";
  return cleanPath
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}

function otherLocale(locale: Locale): Locale {
  return locale === "ar" ? "en" : "ar";
}

export default function OriginalFlowPage({
  product,
  locale,
  path,
}: OriginalFlowPageProps) {
  const [location, navigate] = useLocation();
  const search = useSearch();
  const searchSuffix = search
    ? search.startsWith("?")
      ? search
      : `?${search}`
    : "";
  const pathCapture = captureForPath(path);
  const [displayVariant, setDisplayVariant] = useState<{
    route: string;
    key: string;
  } | null>(null);
  const capture = useMemo(() => {
    if (
      !pathCapture ||
      pathCapture.productId !== product.id ||
      pathCapture.locale !== locale
    )
      return null;
    // Source behaviour: an 8-digit company number on more-details opens the
    // company form on insured-info; otherwise (11-digit QID) the individual form.
    const carPlan = getCarQuoteState().plan;
    const sourceBranch =
      pathCapture.productId === "car" &&
      pathCapture.route === "car-insurance/flow/insured-info" &&
      getCarQuoteState().qid?.length === 8
        ? "company"
        : pathCapture.productId === "car" &&
            pathCapture.route === "car-insurance/flow/quote" &&
            carPlan
          ? carPlan === "tpl"
            ? "tpl"
            : carPlan === "tpl-plus"
              ? "tplplus"
              : null
          : null;
    return capturedDisplayVariant(
      pathCapture,
      displayVariant?.route === pathCapture.route
        ? displayVariant.key
        : sourceBranch
    );
  }, [pathCapture, product.id, locale, displayVariant]);
  const captureKey = capture
    ? `${capture.productId}:${capture.locale}:${capture.route}:${capture.htmlKey}`
    : `uncaptured:${product.id}:${locale}:${path}`;
  const [loadedFlow, setLoadedFlow] = useState<LoadedFlow | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [workBadgeHeight, setWorkBadgeHeight] = useState(0);
  const workBadge = useRef<HTMLElement>(null);
  const workStatus = useRef<HTMLElement>(null);
  const localPhones = useRef(new Map<string, string>());
  const captureRoot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    syncAccidentsFlowRoute(`/${locale}/${capture?.route ?? ""}`);
    syncAccidentsQuoteRoute(`/${locale}/${capture?.route ?? ""}`);
    syncBoatTypeDisplayRoute(`/${locale}/${capture?.route ?? ""}`);
    syncBoatDetailsRoute(`/${locale}/${capture?.route ?? ""}`);
    syncSchoolFlowRoute(`/${locale}/${capture?.route ?? ""}`);
    return () => {
      syncAccidentsFlowRoute(window.location.pathname);
      syncAccidentsQuoteRoute(window.location.pathname);
      syncBoatTypeDisplayRoute(window.location.pathname);
      syncBoatDetailsRoute(window.location.pathname);
      syncSchoolFlowRoute(window.location.pathname);
    };
  }, [capture?.route, locale]);
  useEffect(() => {
    if (
      capture?.route !== "life-classic/flow/work-info" &&
      capture?.route !== "life-classic/flow/kyc-info" &&
      capture?.route !== "life-classic/flow/beneficiary-info" &&
      capture?.route !== "life-classic/flow/check-out"
    )
      return;
    const badge = workBadge.current;
    if (!badge) return;
    const updateHeight = () =>
      setWorkBadgeHeight(Math.ceil(badge.getBoundingClientRect().height));
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(badge);
    return () => observer.disconnect();
  }, [capture?.route, locale]);
  useEffect(() => {
    if (
      (capture?.route !== "life-classic/flow/work-info" &&
        capture?.route !== "life-classic/flow/kyc-info" &&
        capture?.route !== "life-classic/flow/beneficiary-info" &&
        capture?.route !== "life-classic/flow/check-out") ||
      !statusNote ||
      !workStatus.current
    )
      return;
    if (getComputedStyle(workStatus.current).position === "static")
      workStatus.current.scrollIntoView({ block: "nearest" });
  }, [capture?.route, statusNote]);
  const pendingLocalNotice = useRef<{ path: string; text: string } | null>(
    null
  );
  const insuredLocalNotice = useRef<string | null>(null);
  const calendarLocalNotice = useRef<string | null>(null);

  useEffect(() => {
    let canceled = false;

    if (!capture) {
      setLoadedFlow(null);
      return () => {
        canceled = true;
      };
    }

    const load = originalFlowHtml[htmlKeyForCapture(capture)];
    if (!load) {
      setLoadedFlow({ key: captureKey, html: "", error: true });
      return;
    }
    const assets = loadStyledPage(load, capture.styleHref, {
      "data-original-flow-style": product.id,
    });
    assets.ready
      .then(html => {
        if (!canceled) setLoadedFlow({ key: captureKey, html, error: false });
      })
      .catch(() => {
        if (!canceled)
          setLoadedFlow({ key: captureKey, html: "", error: true });
      });

    return () => {
      canceled = true;
      assets.release();
    };
  }, [capture, captureKey, product.id]);

  useEffect(() => {
    const pending = pendingLocalNotice.current;
    setStatusNote(pending?.path === location ? pending.text : null);
    pendingLocalNotice.current = null;
    insuredLocalNotice.current = null;
    calendarLocalNotice.current = null;
  }, [captureKey, location]);

  useLayoutEffect(() => {
    if (!capture) return;

    if (
      capture.productId === "car" &&
      capture.route === "car-insurance/flow/phone"
    ) {
      clearCarPublicVehicleSelection();
      clearCarQuoteState();
    }

    const previous = {
      htmlLang: document.documentElement.getAttribute("lang"),
      htmlDir: document.documentElement.getAttribute("dir"),
      bodyDir: document.body.getAttribute("dir"),
      bodyWasRtl: document.body.classList.contains("rtl"),
      title: document.title,
    };
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.body.dir = locale === "ar" ? "rtl" : "ltr";
    document.body.classList.toggle("rtl", locale === "ar");
    document.title = capture.title || product.title[locale];

    return () => {
      if (previous.htmlLang === null)
        document.documentElement.removeAttribute("lang");
      else document.documentElement.lang = previous.htmlLang;
      if (previous.htmlDir === null)
        document.documentElement.removeAttribute("dir");
      else document.documentElement.dir = previous.htmlDir;
      if (previous.bodyDir === null) document.body.removeAttribute("dir");
      else document.body.dir = previous.bodyDir;
      document.body.classList.toggle("rtl", previous.bodyWasRtl);
      document.title = previous.title;
    };
  }, [capture, locale, product.title]);

  useLayoutEffect(() => {
    const ready = loadedFlow?.key === captureKey;
    if (!capture || !ready) return;

    const root = captureRoot.current;
    const main = root ? findFlowMain(root, product.id) : null;
    if (!root || !main) return;
    const cleanupFeedback = installFeedbackLayout(main);

    const unmarkedInputs = Array.from(
      main.querySelectorAll<HTMLInputElement>("input:not([data-local-phone])")
    );
    unmarkedInputs.forEach(input => {
      input.disabled = true;
    });
    main
      .querySelectorAll<HTMLSelectElement>("select")
      .forEach(select => (select.disabled = true));
    main
      .querySelectorAll<HTMLTextAreaElement>("textarea")
      .forEach(textarea => (textarea.disabled = true));
    // Dedicated native owners enable/clean their fields and shared help phone.
    // A generic snapshot would otherwise outlive nodes replaced by its disposer.
    const cleanupControls = main.matches(
      '[data-product-id="boat-flow-speed"], [data-product-id="boat-flow-details"], [data-product-id="car-flow-quote"]'
    )
      ? () => {}
      : enableLocalPreviewControls(main);
    const cleanupCar = installCarVehicleControls(main, {
      locale,
      route: capture.route,
      navigate,
      onNotice: setStatusNote,
    });
    const cleanupCarDetails = installCarMoreDetailsControls(main, {
      locale,
      route: capture.route,
      navigate,
      onNotice: setStatusNote,
    });
    const cleanupCarDownstream = installCarDownstreamControls(main, {
      locale,
      route: capture.route,
      navigate,
      onNotice: setStatusNote,
    });
    const cleanupCarPlans = installCarPlansControls(main, {
      locale,
      route: capture.route,
      navigate,
    });
    const cleanupQuoteError = installCarQuoteErrorControls(main, {
      locale,
      onNotice: setStatusNote,
    });
    const cleanupCarQuote = installCarQuoteControls(main, {
      locale,
      onNotice: setStatusNote,
      navigate,
    });
    const cleanupCarCalendar = installCarCalendarControls(main, {
      locale,
      onNotice: text => {
        calendarLocalNotice.current = text;
        setStatusNote(text);
      },
      navigate,
    });
    const cleanupCarCompletion = installCarCompletionControls(main, {
      locale,
      route: capture.route,
      navigate,
      onNotice: setStatusNote,
    });
    const cleanupCarInsured = installObservedCarInsuredCompanyControls(main, {
      locale,
      route: capture.route,
      navigate,
      onNotice: text => {
        insuredLocalNotice.current = text;
        setStatusNote(text);
      },
      isRouteRegistered: path => captureForPath(path)?.productId === "car",
    });
    const cleanupSchool =
      product.id === "school" && capture.route === "school-fees/about"
        ? installSchoolQuoteControls(main, search)
        : () => {};
    const cleanupSummary =
      product.id === "school" &&
      (capture.route === "school-fees/personal-details" ||
        capture.route === "school-fees/quote")
        ? installSchoolSummaryContext(main, search)
        : () => {};
    const cleanupProduct = installRegisteredProductControls(main, {
      productId: product.id,
      locale,
      route: capture.route + searchSuffix,
      navigate,
      onNotice: setStatusNote,
    });

    main.querySelectorAll<HTMLAnchorElement>("a[href]").forEach(anchor => {
      const local = localHref(anchor.getAttribute("href") ?? "", locale);
      if (!local) return;
      anchor.href = local;
      // Travel source PDFs open in a new tab; keep that so the RAM flow survives.
      if (
        product.id === "travel" &&
        /\.pdf(?:[?#]|$)/i.test(local) &&
        anchor.getAttribute("target") === "_blank"
      ) {
        anchor.setAttribute("rel", "noopener noreferrer");
        return;
      }
      anchor.removeAttribute("target");
      anchor.removeAttribute("rel");
      anchor.dataset.localLink = "";
    });

    main
      .querySelectorAll<HTMLElement>("[data-original-flow-language]")
      .forEach(control => {
        const label = control.textContent?.trim();
        if (label === "English" || label === "EN")
          control.dataset.originalFlowLanguage = "en";
        else if (label === "Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©" || label === "AR")
          control.dataset.originalFlowLanguage = "ar";
      });
    main
      .querySelectorAll<HTMLAnchorElement>("a.language-switch")
      .forEach(control => {
        const targetLocale = otherLocale(locale);
        control.dataset.originalFlowLanguage = targetLocale;
        control.href = `/${targetLocale}/${routeWithoutLocale(path)}${searchSuffix}`;
        control.removeAttribute("target");
        control.removeAttribute("rel");
      });

    const phones = Array.from(
      main.querySelectorAll<HTMLInputElement>(
        'input[data-local-phone]:not([data-local-phone-owner="life-classic"]):not([data-local-phone-owner="accidents-quote"])'
      )
    );
    const phoneListeners = phones.map((phone, index) => {
      const phoneIdentifier = phone.name || phone.id || String(index);
      const key = `${captureKey}:${phoneIdentifier}`;
      const digits = qatarPhoneDigits(
        localPhones.current.get(key) ?? phone.value
      );
      localPhones.current.set(key, digits);
      phone.disabled = false;
      phone.readOnly = false;
      phone.removeAttribute("aria-disabled");
      phone.type = "tel";
      phone.dir = "ltr";
      phone.autocomplete = "off";
      phone.inputMode = "tel";
      phone.dataset.private = "true";
      phone.dataset.mask = "qatar-phone";
      phone.value = formatProductPhone(product.id, digits);

      const handleInput = () => {
        const nextDigits = qatarPhoneDigits(phone.value);
        localPhones.current.set(key, nextDigits);
        if (product.id === "car") patchCarQuoteState({ phone: nextDigits });
        phone.value = formatProductPhone(product.id, nextDigits);
        phone.setCustomValidity("");
        phone.removeAttribute("aria-invalid");
      };
      const handleBlur = () => {
        phone.value = formatProductPhone(
          product.id,
          localPhones.current.get(key) ?? ""
        );
      };
      phone.addEventListener("input", handleInput);
      phone.addEventListener("blur", handleBlur);
      return { handleBlur, handleInput, key, phone };
    });

    const phoneForTrigger = (trigger: Element) => {
      const form = trigger.closest("form");
      const scope = form && main.contains(form) ? form : main;
      return scope.querySelector<HTMLInputElement>("input[data-local-phone]");
    };

    const validatePhone = (trigger: Element) => {
      const phone = phoneForTrigger(trigger);
      if (!phone) return true;
      if (!isCompleteProductPhone(product.id, phone.value)) {
        phone.setCustomValidity(
          sourcePhoneError(product.id, locale, phone.value)
        );
        phone.reportValidity();
        return false;
      }
      phone.setCustomValidity("");
      return true;
    };

    const goToNext = (trigger: Element) => {
      const carNext = `/${locale}/car-insurance/flow/chassis-number`;
      const requested = trigger.getAttribute("data-original-flow-next");
      const explicitPath = requested?.startsWith(`/${locale}/`)
        ? requested
        : requested && !requested.startsWith("/")
          ? `/${locale}/${requested}`
          : null;
      const explicitCapture = explicitPath
        ? captureForPath(explicitPath)
        : null;
      const next =
        (explicitCapture?.productId === capture.productId &&
        explicitCapture.locale === locale
          ? explicitPath
          : null) ||
        nextCapturedPath(capture) ||
        (capture.productId === "school" && capture.route === "school-fees/about"
          ? `/${locale}/school-fees/personal-details`
          : capture.productId === "car" &&
              capture.route === "car-insurance/flow/phone" &&
              captureForPath(carNext)
            ? carNext
            : null);
      if (next) navigate(next);
      else
        setStatusNote(
          product.id === "hotels"
            ? locale === "ar"
              ? "Ù‡Ø°Ù‡ Ù„Ù‚Ø·Ø© Ø¹Ø§Ù…Ø© Ù…Ø¤Ø±Ø®Ø© ÙˆÙ„ÙŠØ³Øª Ø®Ø¯Ù…Ø© Ø­Ø¬Ø². ÙØ­Øµ Ø§Ù„ØªÙˆÙØ± ÙˆØ§Ù„Ø£Ø³Ø¹Ø§Ø± Ø§Ù„Ø­Ø§Ù„ÙŠØ© ÙˆØ§Ù„Ø­Ø¬Ø² ØºÙŠØ± Ù…Ø±Ø¨ÙˆØ· ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„Ù†Ø³Ø®Ø©."
              : "This is a dated public capture, not a booking service. Live availability, current prices and booking are not connected."
            : statusCopy[locale]
        );
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !root.contains(target)) return;
      // The native vehicle adapter owns its form before the generic flow gate.
      if (
        product.id === "car" &&
        [
          "car-insurance/flow/chassis-number",
          "car-insurance/flow/more-details",
        ].includes(capture.route) &&
        main.contains(target) &&
        !target.closest(
          ".flow-widget__header-return, [data-original-flow-language], a[data-local-link]"
        )
      )
        return;
      const back = target.closest(
        ".return_rr, .flow-widget__header-return, .back-button-qc, .flow-section__button-back, .breadcrumb-nav__back-button"
      );
      if (back && main.contains(back)) {
        event.preventDefault();
        event.stopPropagation();
        navigate(
          previousCapturedPath(capture, product.route) +
            (product.id === "school" || product.id === "hotels"
              ? searchSuffix
              : "")
        );
        return;
      }
      const languageButton = target.closest<HTMLElement>(
        "[data-original-flow-language]"
      );
      if (languageButton && root.contains(languageButton)) {
        event.preventDefault();
        event.stopPropagation();
        const requested = languageButton.dataset.originalFlowLanguage;
        const targetLocale: Locale =
          requested === "ar" || requested === "en"
            ? requested
            : otherLocale(locale);
        const targetPath = `/${targetLocale}/${routeWithoutLocale(path)}${searchSuffix}`;
        const equivalent = captureForPath(targetPath);
        if (
          equivalent?.productId === product.id &&
          equivalent.locale === targetLocale
        )
          navigate(targetPath);
        else setStatusNote(capture.blocker || statusCopy[locale]);
        return;
      }

      const schoolContinue = target.closest<HTMLAnchorElement>(
        'a[data-sf-role="continue-button"]'
      );
      if (
        schoolContinue &&
        product.id === "school" &&
        capture.route === "school-fees/about"
      ) {
        event.preventDefault();
        event.stopPropagation();
        const href = schoolContinue.getAttribute("href");
        if (
          schoolContinue.getAttribute("aria-disabled") !== "true" &&
          href?.startsWith("/")
        )
          navigate(href);
        else
          main
            .querySelector<HTMLElement>(
              '[aria-invalid="true"], .sf-form-input.is-error'
            )
            ?.focus();
        return;
      }

      const gate = target.closest<HTMLElement>(
        "[data-original-flow-gate], [data-original-flow-next], .hotel-details-header__select"
      );
      if (gate && main.contains(gate)) {
        event.preventDefault();
        event.stopPropagation();
        if (validatePhone(gate)) goToNext(gate);
        return;
      }
      const link = target.closest<HTMLAnchorElement>("a[data-local-link]");
      if (
        link &&
        main.contains(link) &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        event.button === 0
      ) {
        const next = localHref(link.getAttribute("href") ?? "", locale);
        if (next) {
          if (/\.pdf(?:[?#]|$)/i.test(next)) {
            link.href = next;
            link.removeAttribute("data-local-link");
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          navigate(next);
        }
      }
    };

    const handleSubmit = (event: SubmitEvent) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !main.contains(form)) return;
      if (
        product.id === "car" &&
        [
          "car-insurance/flow/chassis-number",
          "car-insurance/flow/more-details",
        ].includes(capture.route)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      const submitter = event.submitter;
      const trigger =
        submitter instanceof Element && main.contains(submitter)
          ? submitter
          : form;
      if (validatePhone(trigger)) goToNext(trigger);
    };

    root.addEventListener("click", handleClick);
    root.addEventListener("submit", handleSubmit);

    return () => {
      cleanupFeedback();
      cleanupCar();
      cleanupCarDetails();
      cleanupCarDownstream();
      cleanupCarPlans();
      cleanupQuoteError();
      cleanupCarQuote();
      cleanupCarCalendar();
      cleanupCarCompletion();
      cleanupCarInsured();
      cleanupSchool();
      cleanupSummary();
      cleanupProduct();
      cleanupControls();
      phoneListeners.forEach(({ handleBlur, handleInput, key, phone }) => {
        phone.removeEventListener("input", handleInput);
        phone.removeEventListener("blur", handleBlur);
        localPhones.current.set(key, qatarPhoneDigits(phone.value));
      });
      root.removeEventListener("click", handleClick);
      root.removeEventListener("submit", handleSubmit);
    };
  }, [
    capture,
    captureKey,
    loadedFlow,
    locale,
    navigate,
    path,
    search,
    searchSuffix,
    product.id,
    product.route,
  ]);

  const title = capture?.title || product.title[locale];
  const viewKey = `${path}:${captureKey}`;
  const productHref = `/${locale}/${product.route}`;
  const hasNativeBoatShell =
    capture?.route === "boat-yacht-insurance/boat-marina" ||
    capture?.route === "boat-yacht-insurance/boat-material" ||
    capture?.route === "boat-yacht-insurance/boat-type" ||
    capture?.route === "boat-yacht-insurance/boat-speed" ||
    !!boatDetailStep(capture?.route ?? "");
  const isPersonalDetails =
    capture?.route === "life-classic/flow/personal-details";
  const isWorkInfo = capture?.route === "life-classic/flow/work-info";
  const isKycInfo = capture?.route === "life-classic/flow/kyc-info";
  const isBeneficiaryInfo =
    capture?.route === "life-classic/flow/beneficiary-info";
  const isCheckOut = capture?.route === "life-classic/flow/check-out";
  const hasOwnerFormReference =
    isWorkInfo || isKycInfo || isBeneficiaryInfo || isCheckOut;
  const ownerFormNoticeClass = isWorkInfo
    ? "work-info"
    : isKycInfo
      ? "kyc-info"
      : isBeneficiaryInfo
        ? "beneficiary-info"
        : "check-out";
  const hasClassicReferenceTools =
    isPersonalDetails ||
    hasOwnerFormReference ||
    capture?.route === "life-classic/flow/plans" ||
    capture?.route === "life-classic/flow/limits";
  const uncapturedMain = `<main class="qic-original-flow-empty"><h1>${escapeHtml(product.title[locale])}</h1><p>${uncapturedCopy[locale]}</p><a href="${productHref}">${locale === "ar" ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ ØµÙØ­Ø© Ø§Ù„Ù…Ù†ØªØ¬" : "Back to the product page"}</a></main>`;
  const loadingMain = `<main class="qic-original-flow-empty" aria-busy="true"><p>${locale === "ar" ? "ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø´Ø§Ø´Ø©â€¦" : "Loading screenâ€¦"}</p></main>`;
  const errorMain = `<main class="qic-original-flow-empty"><h1>${escapeHtml(title)}</h1><p>${loadErrorCopy[locale]}</p><a href="${productHref}">${locale === "ar" ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ ØµÙØ­Ø© Ø§Ù„Ù…Ù†ØªØ¬" : "Back to the product page"}</a></main>`;
  const ready = loadedFlow?.key === captureKey;
  const mainHtml = !capture
    ? uncapturedMain
    : !ready
      ? loadingMain
      : loadedFlow.error
        ? errorMain
        : loadedFlow.html;
  const markupPayload = useMemo(() => ({ __html: mainHtml }), [mainHtml]);

  if (!capture) {
    return (
      <Home
        mainHtml={mainHtml}
        product={product}
        showDemoNotice
        title={title}
        viewKey={viewKey}
      />
    );
  }

  return (
    <>
      <div
        ref={captureRoot}
        className="qic-original-flow-capture-root"
        dangerouslySetInnerHTML={markupPayload}
      />
      {capture.route === "personal-accident-insurance/payment-select-plan" ||
      capture.route === "personal-accident-insurance/quote" ||
      hasNativeBoatShell ? (
        <nav
          className={`qic-original-flow-plans-language${hasNativeBoatShell ? " qic-original-flow-plans-language--boat-marina" : ""}`}
          aria-label={locale === "ar" ? "Ù„ØºØ© Ø§Ù„ØµÙØ­Ø©" : "Page language"}
          dir={locale === "ar" ? "rtl" : "ltr"}
        >
          <a
            href={`/${locale === "ar" ? "en" : "ar"}/${capture.route}`}
            onClick={event => {
              if (
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.button !== 0
              )
                return;
              event.preventDefault();
              navigate(`/${locale === "ar" ? "en" : "ar"}/${capture.route}`);
            }}
          >
            {locale === "ar" ? "English" : "Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©"}
          </a>
        </nav>
      ) : (
        <aside
          ref={workBadge}
          className={`qic-original-flow-badge${hasOwnerFormReference ? ` qic-original-flow-badge--${ownerFormNoticeClass}` : ""}`}
          dir={
            hasOwnerFormReference
              ? locale === "ar"
                ? "rtl"
                : "ltr"
              : undefined
          }
          role="note"
        >
          {hasClassicReferenceTools ? (
            <p
              className="qic-original-flow-reference-prices"
              data-local-reference-price-note
            >
              {locale === "ar"
                ? isPersonalDetails
                  ? "Ù…Ø¨Ù„Øº655.00Ø±.Ù‚ Ù…Ø±Ø¬Ø¹ Ø§Ù„ØµÙˆØ±Ø©Ø› Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ù…Ù„ÙØ§Øª Ù…Ø­Ù„ÙŠ ÙˆÙ…Ø¤Ù‚ØªØŒ Ø¨Ù„Ø§ Ø¥Ø±Ø³Ø§Ù„ Ø£Ùˆ Ø­ÙØ¸ Ø¹Ù„Ù‰ Ø®Ø§Ø¯Ù…"
                  : isWorkInfo
                    ? "Ù…Ø¨Ù„Øº3,523.00Ø±.Ù‚ ÙˆØ§Ù„ØªÙˆØ§Ø±ÙŠØ® Ù…Ø±Ø¬Ø¹ Ø§Ù„ØµÙˆØ±Ø©Ø› Ø­Ù‚ÙˆÙ„ Ø§Ù„Ø¹Ù…Ù„ Ù…Ø­Ù„ÙŠØ© ÙˆÙ…Ø¤Ù‚ØªØ©ØŒ Ø¨Ù„Ø§ Ø¥Ø±Ø³Ø§Ù„ Ø£Ùˆ Ø­ÙØ¸"
                    : isKycInfo
                      ? "Ù…Ø¨Ù„Øº3,523.00Ø±.Ù‚ ÙˆØ§Ù„ØªÙˆØ§Ø±ÙŠØ® Ù…Ø±Ø¬Ø¹ Ø§Ù„ØµÙˆØ±Ø©Ø› Ø¥Ø¬Ø§Ø¨Ø§Øª Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ Ù…Ø­Ù„ÙŠØ© ÙˆÙ…Ø¤Ù‚ØªØ©ØŒ Ø¨Ù„Ø§ Ø¥Ø±Ø³Ø§Ù„ Ø£Ùˆ Ø­ÙØ¸"
                      : isBeneficiaryInfo
                        ? "Ù…Ø¨Ù„Øº3,523.00Ø±.Ù‚ ÙˆØ§Ù„ØªÙˆØ§Ø±ÙŠØ® Ù…Ø±Ø¬Ø¹ Ø§Ù„ØµÙˆØ±Ø©Ø› Ø­Ù‚ÙˆÙ„ Ø§Ù„Ù…Ø³ØªÙÙŠØ¯ Ù…Ø­Ù„ÙŠØ© ÙˆÙ…Ø¤Ù‚ØªØ©ØŒ Ø¨Ù„Ø§ Ø¥Ø±Ø³Ø§Ù„ Ø£Ùˆ ØªØ®Ø²ÙŠÙ† Ø¯Ø§Ø¦Ù…"
                        : isCheckOut
                          ? "Ù…Ø¨Ù„Øº3,523.00Ø±.Ù‚ ÙˆØ§Ù„ØªÙˆØ§Ø±ÙŠØ® Ù…Ø±Ø¬Ø¹ Ø§Ù„ØµÙˆØ±Ø©Ø› Ù‡Ø°Ù‡ ÙˆØ§Ø¬Ù‡Ø© ØªØ£ÙƒÙŠØ¯ Ù…Ø­Ù„ÙŠØ© Ø¨Ù„Ø§ Ø¯ÙØ¹ Ø£Ùˆ Ø¥ØµØ¯Ø§Ø± ØªØ£Ù…ÙŠÙ†"
                          : capture.route === "life-classic/flow/limits"
                            ? "Ø£Ø±Ù‚Ø§Ù… Ù„Ù‚Ø·Ø© Ø¨Ù„Ø³ Ù…Ø±Ø¬Ø¹ÙŠØ©Ø› Ù„ÙŠØ³Øª ØªØ³Ø¹ÙŠØ± ÙƒÙ„Ø§Ø³ÙŠÙƒ Ø£Ùˆ Ø¹Ø±Ø¶Ø§Ù‹ Ø­ÙŠØ§Ù‹"
                            : "Ø£Ø³Ø¹Ø§Ø± Ø§Ù„ØµÙˆØ±Ø© Ù…Ø±Ø¬Ø¹ÙŠØ© ÙˆÙ„ÙŠØ³Øª Ø¹Ø±Ø¶ Ø³Ø¹Ø± Ø­ÙŠ"
                : isPersonalDetails
                  ? "655.00 QAR is a screenshot reference; file selection is local and temporary, with no submission or server storage"
                  : isWorkInfo
                    ? "3,523.00 QAR and dates are screenshot references; work fields are local and temporary, with no submission or storage"
                    : isKycInfo
                      ? "3,523.00 QAR and dates are screenshot references; form answers are local and temporary, with no submission or storage"
                      : isBeneficiaryInfo
                        ? "3,523.00 QAR and dates are screenshot references; beneficiary fields are local and temporary, with no submission or persistent storage"
                        : isCheckOut
                          ? "3,523.00 QAR and dates are screenshot references; local confirmation UI only, with no payment or insurance issuance"
                          : capture.route === "life-classic/flow/limits"
                            ? "Plus screenshot figures only; not Classic pricing or a live quote"
                            : "Screenshot prices are reference-only, not a live quote"}
            </p>
          ) : null}
          {isCheckOut ? (
            <p
              className="qic-original-flow-reference-prices"
              data-local-checkout-preview-note
            >
              {locale === "ar"
                ? "Ù„Ø§ ØªÙØ³ØªØ¹Ø§Ø¯ Ø¨ÙŠØ§Ù†Ø§Øª ØµØ§Ø­Ø¨ Ø§Ù„ÙˆØ«ÙŠÙ‚Ø© ÙˆØ§Ù„Ø¹Ù…Ù„ Ø§Ù„Ø³Ø§Ø¨Ù‚Ø©. ÙŠÙ…ÙƒÙ†Ùƒ ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ù…Ù„Ø®Øµ ÙˆØ­ÙØ¸Ù‡ Ù…Ø¤Ù‚ØªØ§Ù‹ Ø¯Ø§Ø®Ù„ Ù‡Ø°Ù‡ Ø§Ù„ØµÙØ­Ø© ÙÙ‚Ø·Ø› ØªÙÙ…Ø³Ø­ Ø§Ù„Ù‚ÙŠÙ… Ø¹Ù†Ø¯ Ø§Ù„Ù…ØºØ§Ø¯Ø±Ø© Ø£Ùˆ ØªØºÙŠÙŠØ± Ø§Ù„Ù„ØºØ© ÙˆÙ„Ø§ ØªÙØ±Ø³Ù„ Ø¥Ù„Ù‰ Ø®Ø¯Ù…Ø© Ø§Ù„ØªØ£Ù…ÙŠÙ†."
                : "Earlier policyholder and work details are not restored. You can edit and save the summary temporarily on this page only; values clear on departure or language change and are not sent to an insurance service."}
            </p>
          ) : null}
          {hasOwnerFormReference ? (
            <p
              className="qic-original-flow-reference-prices"
              data-local-work-cover-copy-note
            >
              {locale === "ar"
                ? "Ø£ÙˆØµØ§Ù Ø§Ù„ØªØºØ·ÙŠØ§Øª Ù…Ø±Ø¬Ø¹ Ø¨Ù„Ø³ Ù…ÙˆØ«Ù‚ Ù…Ù† QICØŒ ÙˆÙ„ÙŠØ³Øª ØªÙØ§ØµÙŠÙ„ Ø¹Ø±Ø¶ Ù…Ø®ØµØµ Ø£Ùˆ Ø­Ø¯ÙˆØ¯ ØªØºØ·ÙŠØ© Ù…Ø­Ø³ÙˆØ¨Ø©."
                : "Cover descriptions are source-backed QIC Plus reference copy, not personalized quote details or calculated limits."}
            </p>
          ) : null}
          <details>
            <summary>
              <strong>
                {
                  (capture.provenance === "public-template"
                    ? recoveredCopy
                    : unofficialCopy)[locale]
                }
              </strong>
            </summary>
            {capture.blocker ? (
              <span>
                {blockerLabel[locale]} {capture.blocker}
              </span>
            ) : null}
            {hasClassicReferenceTools ? (
              <nav
                className="qic-original-flow-stage-index"
                aria-label={
                  locale === "ar"
                    ? "Ø£Ø¯ÙˆØ§Øª Ø§Ù„Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„Ù…Ø­Ù„ÙŠØ©"
                    : "Local preview controls"
                }
              >
                <a
                  href={`/${locale}/${capture.previousRoute ?? "life-classic"}`}
                  onClick={event => {
                    if (
                      event.ctrlKey ||
                      event.metaKey ||
                      event.shiftKey ||
                      event.button !== 0
                    )
                      return;
                    event.preventDefault();
                    navigate(
                      `/${locale}/${capture.previousRoute ?? "life-classic"}`
                    );
                  }}
                >
                  {isPersonalDetails
                    ? locale === "ar"
                      ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø­Ø¯ÙˆØ¯ Ø§Ù„ØªØºØ·ÙŠØ©"
                      : "Back to coverage limits"
                    : isWorkInfo
                      ? locale === "ar"
                        ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø´Ø®ØµÙŠØ©"
                        : "Back to personal details"
                      : isKycInfo
                        ? locale === "ar"
                          ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø§Ù„Ø¹Ù…Ù„"
                          : "Back to work information"
                        : isBeneficiaryInfo
                          ? locale === "ar"
                            ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø§Ù„Ù†Ù…ÙˆØ°Ø¬"
                            : "Back to the form"
                          : isCheckOut
                            ? locale === "ar"
                              ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø§Ù„Ù…Ø³ØªÙÙŠØ¯"
                              : "Back to beneficiary"
                            : capture.route === "life-classic/flow/limits"
                              ? locale === "ar"
                                ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø§Ù„Ø®Ø·Ø·"
                                : "Back to plans"
                              : locale === "ar"
                                ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ ÙƒÙ„Ø§Ø³ÙŠÙƒ"
                                : "Back to Classic"}
                </a>
                <span aria-hidden="true"> Â· </span>
                <a
                  href={`/${locale === "ar" ? "en" : "ar"}/${capture.route}`}
                  onClick={event => {
                    if (
                      event.ctrlKey ||
                      event.metaKey ||
                      event.shiftKey ||
                      event.button !== 0
                    )
                      return;
                    event.preventDefault();
                    navigate(
                      `/${locale === "ar" ? "en" : "ar"}/${capture.route}`
                    );
                  }}
                >
                  {locale === "ar" ? "English" : "Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©"}
                </a>
              </nav>
            ) : null}
            {pathCapture?.variantKey &&
            pathCapture.variants?.length &&
            !(
              pathCapture.productId === "car" &&
              (pathCapture.route === "car-insurance/flow/insured-info" ||
                pathCapture.route === "car-insurance/flow/quote")
            ) ? (
              <div
                className="qic-original-flow-variants"
                role="group"
                aria-label={
                  locale === "ar"
                    ? "ÙØ±Ø¹ Ø§Ù„Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„Ù…Ø­Ù„ÙŠØ©"
                    : "Local display branch"
                }
              >
                <p>
                  {locale === "ar"
                    ? "Ø§Ø®ØªÙŠØ§Ø± ÙØ±Ø¹ Ø§Ù„Ø§Ø³ØªØ¹Ø±Ø§Ø¶ ÙÙ‚Ø·Ø› Ù„ÙŠØ³ ØªØµÙ†ÙŠÙØ§Ù‹ Ø£Ùˆ Ø·Ù„Ø¨Ø§Ù‹ Ù„Ø¯Ù‰ QIC:"
                    : "Display branch only; not a classification or application with QIC:"}
                </p>
                {[
                  {
                    key: pathCapture.variantKey,
                    label: pathCapture.variantLabel ?? pathCapture.variantKey,
                  },
                  ...pathCapture.variants,
                ].map(variant => (
                  <button
                    key={variant.key}
                    type="button"
                    data-local-display-variant={variant.key}
                    aria-pressed={capture.variantKey === variant.key}
                    onClick={() =>
                      setDisplayVariant({
                        route: pathCapture.route,
                        key: variant.key,
                      })
                    }
                  >
                    {variant.label}
                  </button>
                ))}
              </div>
            ) : null}
            {product.id === "car" ? (
              <nav
                className="qic-original-flow-stage-index"
                aria-label={
                  locale === "ar"
                    ? "Ø§Ø³ØªØ¹Ø±Ø§Ø¶ Ø§Ù„Ø´Ø§Ø´Ø§Øª Ø§Ù„Ù…Ù†Ù‚ÙˆÙ„Ø©"
                    : "Captured screen index"
                }
              >
                <p>
                  {locale === "ar"
                    ? "Ø§Ø³ØªØ¹Ø±Ø§Ø¶ Ø§Ù„Ø´Ø§Ø´Ø§Øª ÙÙ‚Ø·ØŒ ÙˆÙ„ÙŠØ³ Ø·Ù„Ø¨ ØªØ£Ù…ÙŠÙ†:"
                    : "Screen preview only, not an insurance application:"}
                </p>
                <ol>
                  {carPreviewStageLinks(locale).map(item => (
                    <li key={item.path}>
                      <a
                        href={item.path}
                        aria-current={
                          capture.route.endsWith(`/${item.stage}`)
                            ? "page"
                            : undefined
                        }
                        onClick={event => {
                          if (
                            event.ctrlKey ||
                            event.metaKey ||
                            event.shiftKey ||
                            event.button !== 0
                          )
                            return;
                          event.preventDefault();
                          navigate(item.path);
                        }}
                      >
                        {item.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}
            {(product.id === "car" ||
              capture.route === "visitors/holder-info" ||
              capture.route === "visitors/quote" ||
              capture.route === "personal-accident-insurance/user-id" ||
              capture.route === "personal-accident-insurance/members" ||
              capture.route === "personal-accident-insurance/user-startdate" ||
              capture.route === "personal-accident-insurance/user-contacts" ||
              capture.route ===
                "personal-accident-insurance/payment-select-plan") &&
            captureForPath(
              `/${locale === "ar" ? "en" : "ar"}/${capture.route}`
            ) ? (
              <a
                href={`/${locale === "ar" ? "en" : "ar"}/${capture.route}`}
                onClick={event => {
                  if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.button !== 0
                  )
                    return;
                  event.preventDefault();
                  navigate(
                    `/${locale === "ar" ? "en" : "ar"}/${capture.route}`
                  );
                }}
              >
                {locale === "ar" ? "English" : "Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©"}
              </a>
            ) : null}
          </details>
          {product.id === "car" ? (
            <ProviderQuoteLauncher locale={locale} />
          ) : null}
        </aside>
      )}
      {statusNote ? (
        <aside
          ref={workStatus}
          className={`qic-original-flow-status${hasOwnerFormReference ? ` qic-original-flow-status--${ownerFormNoticeClass}` : ""}`}
          dir={
            hasOwnerFormReference
              ? locale === "ar"
                ? "rtl"
                : "ltr"
              : undefined
          }
          style={
            hasOwnerFormReference
              ? ({
                  "--qic-work-badge-height": `${workBadgeHeight}px`,
                } as CSSProperties)
              : undefined
          }
          role="status"
          aria-live="polite"
        >
          <button
            className="qic-original-flow-status__close"
            type="button"
            aria-label={locale === "ar" ? "Ø¥ØºÙ„Ø§Ù‚" : "Close"}
            onClick={() => setStatusNote(null)}
          >
            Ã—
          </button>
          <p>{statusNote}</p>
        </aside>
      ) : null}
    </>
  );
}

