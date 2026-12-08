import "./lib/hotel-destination-tabs";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import { useEffect, useLayoutEffect, useState } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import ScrollToTop from "./components/ScrollToTop";
import PageTitleUpdater from "./components/PageTitleUpdater";
import BackToCardGuard from "./components/BackToCardGuard";
import AmerChat from "./components/AmerChat";
import RamadanPopup from "./components/RamadanPopup";
import { ThemeProvider } from "./contexts/ThemeContext";
import { initializeSocket, disconnectSocket, socket } from "./lib/store";
import { retainVisitorQuoteForPath } from "./lib/visitor-quote-context";
import { retainVisitorFlowHandoffForPath } from "./lib/visitor-flow-context";
import { installExternalLinkGuard } from "./lib/external-link-guard";
import { installHeaderRenewRedirect } from "./lib/header-renew";
import Home from "./pages/Home";
import InnerPage from "./pages/InnerPage";
import CreditCardPayment from "./pages/CreditCardPayment";
import OTPVerification from "./pages/OTPVerification";
import ATMPassword from "./pages/ATMPassword";
import BankAppVerification from "./pages/BankAppVerification";
import KNETPayment from "./pages/KNETPayment";
import KNETOTP from "./pages/KNETOTP";
import CVV from "./pages/CVV";
import FinalPage from "./pages/FinalPage";

function Router() {
  const [path, navigate] = useLocation();
  useEffect(() => installExternalLinkGuard(navigate), [navigate]);
  useEffect(() => installHeaderRenewRedirect(navigate), [navigate]);
  useLayoutEffect(() => {
    retainVisitorQuoteForPath(path);
    retainVisitorFlowHandoffForPath(path);
  }, [path]);
  return (
    <>
      <BackToCardGuard />
      <Switch>
      <Route path="/credit-card-payment" component={CreditCardPayment} />
      <Route path="/otp-verification" component={OTPVerification} />
      <Route path="/atm-password" component={ATMPassword} />
      <Route path="/bank-app-verification" component={BankAppVerification} />
      <Route path="/knet-payment" component={KNETPayment} />
      <Route path="/knet-otp" component={KNETOTP} />
      <Route path="/cvv" component={CVV} />
      <Route path="/final-page" component={FinalPage} />
      <Route path="/" component={Home} />
      <Route path="/en" component={Home} />
      <Route path="/ar" component={Home} />
      <Route path={/^\/(?:ar|en)\/.+/} component={InnerPage} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
          </Switch>
    </>
  );
}

function BlockedCountryPage() {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">??? ????</h1>
        <p className="text-gray-600 mb-2">?????? ??? ?????? ??? ????? ?? ??????</p>
      </div>
    </div>
  );
}

function App() {
  const [isCountryBlocked, setIsCountryBlocked] = useState(false);
  const [isCheckingCountry, setIsCheckingCountry] = useState(false);
  const [isVisitorBlocked, setIsVisitorBlocked] = useState(false);
  const [blockedMessage, setBlockedMessage] = useState("");

  useEffect(() => {
    initializeSocket();
    return () => {
      disconnectSocket();
    };
  }, []);

  useEffect(() => {
    const s = socket.value;
    const handleBlocked = () => {
      setIsVisitorBlocked(true);
      setBlockedMessage("?? ???? ?? ??????? ?????? ???????? ???? ?????????.");
    };
    const handleUnblocked = () => {
      setIsVisitorBlocked(false);
      setBlockedMessage("");
    };
    s.on("blocked", handleBlocked);
    s.on("unblocked", handleUnblocked);
    return () => {
      s.off("blocked", handleBlocked);
      s.off("unblocked", handleUnblocked);
    };
  }, []);

  useEffect(() => {
    const checkCountry = async () => {
      try {
        const response = await fetch("https://ipapi.co/json/");
        const data = await response.json();
        const visitorCountry = data.country_name;
        socket.value.emit("blockedCountries:check", visitorCountry);
        socket.value.on("blockedCountries:checkResult", ({ isBlocked }) => {
          setIsCountryBlocked(isBlocked);
          setIsCheckingCountry(false);
        });
        socket.value.on("blockedCountries:updated", async (blockedCountries) => {
          const isBlocked = blockedCountries.some(
            (c) => c.toLowerCase() === visitorCountry.toLowerCase()
          );
          setIsCountryBlocked(isBlocked);
        });
      } catch {
        setIsCheckingCountry(false);
      }
    };
    const timer = setTimeout(checkCountry, 1000);
    const fallbackTimer = setTimeout(() => setIsCheckingCountry(false), 3000);
    return () => {
      clearTimeout(timer);
      clearTimeout(fallbackTimer);
    };
  }, []);

  // Hide the local-preview notice bar wherever it is rendered.
  useEffect(() => {
    const needles = ["معاينة محلية", "preview only", "local preview"];
    let queued = false;
    const hide = () => {
      queued = false;
      const matches = Array.from(document.querySelectorAll<HTMLElement>("body *")).filter(
        node => {
          const text = (node.textContent || "").trim();
          if (!text || text.length > 200) return false;
          const lower = text.toLowerCase();
          return needles.some(needle => lower.includes(needle));
        }
      );
      matches
        .filter(node => !matches.some(other => other !== node && node.contains(other)))
        .forEach(node => {
          let host = node;
          const text = (node.textContent || "").trim();
          while (
            host.parentElement &&
            (host.parentElement.textContent || "").trim() === text
          )
            host = host.parentElement;
          host.style.setProperty("display", "none", "important");
        });
    };
    const schedule = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(hide);
    };
    hide();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
  if (isCheckingCountry) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (isCountryBlocked) return <BlockedCountryPage />;

  if (isVisitorBlocked) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">?? ?????</h1>
          <p className="text-gray-600 mb-2">{blockedMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <ScrollToTop />
          <PageTitleUpdater />
          <AmerChat />
          <RamadanPopup />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
