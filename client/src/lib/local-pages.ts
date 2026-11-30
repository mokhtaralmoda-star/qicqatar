import { captureForPath, captures, flowEntryPath } from "./original-flow-pages";
import documentMap from "./qic-document-map.json";

export type Locale = "ar" | "en";
export type LocalProduct = {
  id: string;
  route: string;
  title: Record<Locale, string>;
  image: string;
};

export const localProducts: LocalProduct[] = [
  {
    id: "car",
    route: "car-insurance",
    title: { ar: "تأمين السيارة", en: "Car insurance" },
    image: "/qic-assets/car.png",
  },
  {
    id: "visitors",
    route: "visitors",
    title: { ar: "تأمين الزائرين", en: "Visitors insurance" },
    image: "/qic-assets/visitors.png",
  },
  {
    id: "travel",
    route: "travel-insurance",
    title: { ar: "تأمين السفر", en: "Travel insurance" },
    image: "/qic-assets/travel.png",
  },
  {
    id: "hotels",
    route: "travel/hotels",
    title: { ar: "الفنادق", en: "Hotels" },
    image: "/qic-assets/hotels.png",
  },
  {
    id: "life-health",
    route: "life-health-protection",
    title: { ar: "التأمين على الحياة والصحة", en: "Life & health insurance" },
    image: "/qic-assets/life-health-lite.png",
  },
  {
    id: "medical",
    route: "medical-insurance",
    title: {
      ar: "تأمين صحي لك ولعائلتك",
      en: "Medical coverage for you and your family",
    },
    image: "/qic-product-assets/e6056e8518a1e12bd4e2.webp",
  },
  {
    id: "critical-illness",
    route: "critical-illness-insurance",
    title: { ar: "صحتك هي أولويتنا", en: "Your health comes first" },
    image: "/qic-product-assets/5201c77ae9e30446779c.webp",
  },
  {
    id: "income",
    route: "income-protection-insurance",
    title: { ar: "تأمين الدخل", en: "Income insurance" },
    image: "/qic-product-assets/dbd69ef4c6d90cc0e518.webp",
  },
  {
    id: "woman",
    route: "woman-insurance",
    title: { ar: "التأمين الصحي للمرأة", en: "Women’s health insurance" },
    image: "/qic-product-assets/c4955780ac5953af33ee.webp",
  },
  {
    id: "home",
    route: "home-insurance",
    title: { ar: "تأمين محتويات المنزل", en: "Home contents insurance" },
    image: "/qic-assets/home.png",
  },
  {
    id: "accidents",
    route: "personal-accident-insurance",
    title: { ar: "تأمين الحوادث الشخصية", en: "Personal accident insurance" },
    image: "/qic-assets/pab.png",
  },
  {
    id: "boat",
    route: "boat-yacht-insurance",
    title: { ar: "تأمين القوارب واليخوت", en: "Boat & yacht insurance" },
    image: "/qic-assets/boat.png",
  },
  {
    id: "golf",
    route: "golf-insurance",
    title: { ar: "تأمين الغولف", en: "Golf insurance" },
    image: "/qic-assets/golf.png",
  },
  {
    id: "business",
    route: "business-shield",
    title: { ar: "تأمين الأعمال التجارية", en: "Business shield" },
    image: "/qic-assets/business.png",
  },
  {
    id: "school",
    route: "product/school-fees",
    title: { ar: "حماية الرسوم الدراسية", en: "School fees protection" },
    image: "/qic-assets/school.png",
  },
  {
    id: "retirement",
    route: "retirement-insurance",
    title: { ar: "تأمين التقاعد", en: "Retirement insurance" },
    image: "/qic-assets/retirement.png",
  },
  {
    id: "education",
    route: "education-insurance",
    title: { ar: "تأمين التعليم", en: "Education insurance" },
    image: "/qic-assets/education.png",
  },
  {
    id: "bills",
    route: "product/bill-protect",
    title: { ar: "حماية الفواتير", en: "Bill protect" },
    image: "/qic-assets/bill-protect.png",
  },
  {
    id: "gadget",
    route: "product/gadget-insurance",
    title: { ar: "تأمين الأجهزة", en: "Gadget insurance" },
    image: "/qic-assets/gadget.png",
  },
];

export function localeOf(path: string): Locale {
  return path.startsWith("/en") ? "en" : "ar";
}
export function routeWithoutLocale(path: string) {
  return path.replace(/^\/(?:ar|en)(?:\/|$)/, "").replace(/^\/+|\/+$/g, "");
}
export function productForPath(path: string) {
  const route = routeWithoutLocale(path);
  const capture = captureForPath(path);
  return [...localProducts]
    .sort((a, b) => b.route.length - a.route.length)
    .find(
      product =>
        route === product.route ||
        route === `${product.route}/flow` ||
        capture?.productId === product.id ||
        ["1", "2", "3", "complete"].some(
          step => route === `${product.route}/demo/${step}`
        )
    );
}
export function changeLocalePath(path: string, locale: Locale) {
  const clean = path.split(/[?#]/, 1)[0];
  const suffix = path.match(/[?#].*$/)?.[0] ?? "";
  const route = routeWithoutLocale(clean === "/" ? "" : clean);
  return `/${locale}${route ? `/${route}` : ""}${suffix}`;
}

const serviceRoots = [
  "insurance-renewal",
  "claims",
  "insurance-claim",
  "account",
  "contacts",
];
/** Only declared local pages are rewritten. Genuine external links stay explicit. */
export function localHref(href: string, currentLocale: Locale): string | null {
  if (!href || href.startsWith("#")) return null;
  let url: URL;
  try {
    url = new URL(href, window.location.origin);
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(url.protocol)) return null;
  const documentOrigin =
    url.origin === window.location.origin && url.pathname.startsWith("/pdf/")
      ? "https://qic.online"
      : url.origin;
  const localDocument = (documentMap as Record<string, string>)[
    documentOrigin + url.pathname
  ];
  if (localDocument && !url.search) return localDocument + url.hash;
  if (
    url.hostname === "school.qic.online" &&
    /^\/(?:ar|en)?\/?$/.test(url.pathname)
  )
    return `/${currentLocale}/product/school-fees`;
  const hostIsQic = ["qic.online", "www.qic.online"].includes(url.hostname);
  const hostIsLocal = url.origin === window.location.origin;
  if (!hostIsQic && !hostIsLocal) return null;
  const match = url.pathname.match(/^\/(ar|en)(?:\/(.*))?$/);
  if (!match) return null;
  const locale = (match[1] as Locale) || currentLocale;
  const route = (match[2] ?? "").replace(/\/+$/, "");
  if (
    !route ||
    localProducts.some(
      product =>
        route === product.route ||
        route === `${product.route}/flow` ||
        ["1", "2", "3", "complete"].some(
          step => route === `${product.route}/demo/${step}`
        )
    ) ||
    captures.some(
      capture => capture.locale === locale && capture.route === route
    ) ||
    serviceRoots.some(root => route === root || route.startsWith(root + "/"))
  ) {
    return `/${locale}${route ? `/${route}` : ""}${url.search}${url.hash}`;
  }
  return null;
}

export function localizeMarkup(html: string, locale: Locale) {
  const document = new DOMParser().parseFromString(html, "text/html");
  document
    .querySelectorAll<HTMLElement>("main[data-product-id]")
    .forEach(main => {
      main.dir = locale === "ar" ? "rtl" : "ltr";
      main.classList.toggle("rtl", locale === "ar");
      main.lang = locale;
    });
  const pageProduct = localProducts.find(
    product =>
      product.id ===
      document
        .querySelector("main[data-product-id]")
        ?.getAttribute("data-product-id")
  );
  if (pageProduct) {
    const main = document.querySelector<HTMLElement>("main[data-product-id]")!;
    const coverage = main.querySelector<HTMLElement>(
      'section.landing-includes, section[class*="covered"], section[class*="includes"]'
    );
    if (coverage && !coverage.id)
      coverage.id = `local-${pageProduct.id}-coverage`;
    main
      .querySelectorAll<HTMLButtonElement>("button:not([data-local-action])")
      .forEach(button => {
        if (button.closest("a[href]")) return;
        const label = button.textContent?.trim() ?? "";
        if (/policy wording|نص(?:وص)? الوثيقة|نصوص الوثائق/i.test(label))
          button.dataset.localAction = "wordings";
        else if (
          /check your price|get insurance|شراء التأمين|عرض السعر الخاص بك/i.test(
            label
          )
        ) {
          button.dataset.localAction = "demo";
          button.disabled = false;
        } else if (
          /compare polic|what is covered|قارن أنواع|ما الذي تتم تغطيته/i.test(
            label
          ) &&
          coverage
        ) {
          button.dataset.localAction = "scroll";
          button.dataset.localTarget = coverage.id;
        } else if (
          /see claim instructions|file a claim|تقديم مطالبة|اكتشف كيف/i.test(
            label
          )
        ) {
          button.dataset.localAction = "local-route";
          button.dataset.localHref = `/${locale}/claims/${pageProduct.id}`;
        }
      });
  }
  document.querySelectorAll<HTMLAnchorElement>("a[href]").forEach(anchor => {
    const isDemoAction =
      ["demo", "quote", "buy", "continue"].includes(
        anchor.dataset.localAction ?? ""
      ) ||
      !!anchor.querySelector(
        '[data-local-action="demo"], [data-local-action="quote"]'
      );
    const local =
      pageProduct && isDemoAction
        ? (flowEntryPath(pageProduct.id, locale) ??
          `/${locale}/${pageProduct.route}`)
        : localHref(anchor.getAttribute("href") ?? "", locale);
    if (local) {
      anchor.href = local;
      anchor.removeAttribute("target");
      anchor.removeAttribute("rel");
      anchor.dataset.localLink = "";
    }
  });
  return document.body.innerHTML;
}

export function homepageShell(html: string) {
  const document = new DOMParser().parseFromString(html, "text/html");
  const nav = document.querySelector("nav.navbar")?.outerHTML ?? "";
  const footer = document.querySelector("footer")?.outerHTML ?? "";
  return { nav, footer };
}

