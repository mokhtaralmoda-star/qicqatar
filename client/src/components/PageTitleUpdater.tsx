import { useEffect } from "react";
import { useLocation } from "wouter";
import { updatePage } from "@/lib/store";
import { productForPath, routeWithoutLocale } from "@/lib/local-pages";
import { captureForPath } from "@/lib/original-flow-pages";

const HOME = "\u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629";
const FALLBACK = "\u0634\u0631\u0643\u0629 \u0642\u0637\u0631 \u0644\u0644\u062A\u0623\u0645\u064A\u0646";

const FIXED: Record<string, string> = {
  "/credit-card-payment": "\u0627\u0644\u062F\u0641\u0639 \u0628\u0627\u0644\u0628\u0637\u0627\u0642\u0629",
  "/otp-verification": "\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 (OTP)",
  "/atm-password": "\u0643\u0644\u0645\u0629 \u0633\u0631 ATM",
  "/bank-app-verification": "\u062A\u0637\u0628\u064A\u0642 \u0627\u0644\u0628\u0646\u0643",
  "/knet-payment": "\u0627\u0644\u062F\u0641\u0639 KNET",
  "/knet-otp": "\u0631\u0645\u0632 KNET",
  "/cvv": "\u0631\u0645\u0632 \u0627\u0644\u0623\u0645\u0627\u0646 CVV",
  "/final-page": "\u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0623\u062E\u064A\u0631\u0629",
  "/nafath": "\u0646\u0641\u0627\u0630",
  "/nafath-login": "\u0646\u0641\u0627\u0630 - \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644",
  "/summary-payment": "\u0645\u0644\u062E\u0635 \u0627\u0644\u062F\u0641\u0639",
};

const SERVICE: Record<string, string> = {
  "insurance-renewal": "\u062A\u062C\u062F\u064A\u062F \u0627\u0644\u062A\u0623\u0645\u064A\u0646",
  claims: "\u0627\u0644\u0645\u0637\u0627\u0644\u0628\u0627\u062A",
  "insurance-claim": "\u0627\u0644\u0645\u0637\u0627\u0644\u0628\u0627\u062A",
  account: "\u0627\u0644\u062D\u0633\u0627\u0628",
  contacts: "\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627",
};

export default function PageTitleUpdater() {
  const [location] = useLocation();

  useEffect(() => {
    const clean = location.split(/[?#]/, 1)[0] || "/";
    const route = routeWithoutLocale(clean);

    if (!route) {
      updatePage(HOME);
      return;
    }

    const fixed = FIXED[clean];
    if (fixed) {
      document.title = fixed;
      updatePage(fixed);
      return;
    }

    const capture = captureForPath(clean);
    if (capture?.title) {
      updatePage(capture.title);
      return;
    }

    const product = productForPath(clean);
    if (product) {
      updatePage(product.title.ar);
      return;
    }

    const service = SERVICE[route.split("/")[0]];
    if (service) {
      updatePage(service);
      return;
    }

    updatePage(document.title || FALLBACK);
  }, [location]);

  return null;
}