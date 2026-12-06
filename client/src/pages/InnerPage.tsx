import { useEffect, useState } from "react";
import { Redirect, useLocation } from "wouter";
import Home from "./Home";
import ServicePage from "./ServicePage";
import OriginalFlowPage from "./OriginalFlowPage";
import { loadStyledPage } from "@/lib/styled-page-loader";
import {
  localeOf,
  productForPath,
  routeWithoutLocale,
  type LocalProduct,
  type Locale,
} from "@/lib/local-pages";
import "./inner-pages.css";

const productHtml = import.meta.glob<string>("../lib/products/*/*.html", {
  query: "?raw",
  import: "default",
});

type LoadedPage = { key: string; html: string; error: boolean };

function ProductLanding({
  product,
  locale,
  path,
}: {
  product: LocalProduct;
  locale: Locale;
  path: string;
}) {
  const key = `${product.id}:${locale}`;
  const [page, setPage] = useState<LoadedPage | null>(null);
  useEffect(() => {
    let canceled = false;
    const load = productHtml[`../lib/products/${product.id}/${locale}.html`];
    if (!load) {
      setPage({ key, html: "", error: true });
      return;
    }
    const assets = loadStyledPage(
      load,
      `/qic-pages/${product.id}-${locale}.css${product.id === "visitors" ? "?v=23c" : product.id === "travel" ? "?v=travel-v34-r1" : product.id === "home" ? "?v=home-v35-r1" : ""}`,
      { "data-local-product-style": product.id }
    );
    assets.ready
      .then(html => {
        if (!canceled) setPage({ key, html, error: false });
      })
      .catch(() => {
        if (!canceled) setPage({ key, html: "", error: true });
      });
    return () => {
      canceled = true;
      assets.release();
    };
  }, [key, locale, product.id]);

  const ready = page?.key === key;
  const title = `${product.title[locale]}`;
  const loading = `<main class="qic-inner-loading" aria-busy="true"><span class="qic-loading-ring"></span><p>${locale === "ar" ? "تحميل الصفحة…" : "Loading page…"}</p></main>`;
  const error = `<main class="qic-inner-empty"><h1>${product.title[locale]}</h1><p>${locale === "ar" ? "تعذّر تحميل النسخة المحلية لهذه الصفحة. يمكنك العودة وإعادة المحاولة." : "This local page could not be loaded. Please go back and try again."}</p><a href="/${locale}" class="qic-inner-button">${locale === "ar" ? "العودة للرئيسية" : "Back to homepage"}</a></main>`;
  return (
    <Home
      mainHtml={!ready ? loading : page.error ? error : page.html}
      title={title}
      viewKey={`${path}:${ready ? "ready" : "loading"}`}
      product={product}
      showDemoNotice
    />
  );
}

export default function InnerPage() {
  const [path] = useLocation();
  const locale = localeOf(path);
  const product = productForPath(path);
  const route = routeWithoutLocale(path);
  if (product && route.startsWith(`${product.route}/demo/`)) {
    return <Redirect to={`/${locale}/${product.route}`} replace />;
  }
  if (product && route !== product.route)
    return <OriginalFlowPage product={product} locale={locale} path={path} />;
  if (product)
    return <ProductLanding product={product} locale={locale} path={path} />;
  if (
    [
      "insurance-renewal",
      "claims",
      "insurance-claim",
      "account",
      "contacts",
    ].includes(route.split("/")[0])
  )
    return <ServicePage />;
  if (route.startsWith("travel/hotels"))
    return <Redirect to={`/${locale}/travel/hotels`} replace />;
  return (
    <Home
      viewKey={path}
      title={locale === "ar" ? "الصفحة غير موجودة" : "Page not found"}
      mainHtml={`<main class="qic-inner-empty"><h1>404</h1><p>${locale === "ar" ? "هذا المسار غير موجود في النسخة المحلية." : "This route does not exist in the local recreation."}</p><a class="qic-inner-button" href="/${locale}">${locale === "ar" ? "العودة للرئيسية" : "Back to homepage"}</a></main>`}
    />
  );
}
