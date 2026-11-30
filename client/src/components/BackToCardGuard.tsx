import { useEffect } from "react";
import { useLocation } from "wouter";

const GUARDED = [
  "/otp-verification",
  "/atm-password",
  "/bank-app-verification",
  "/knet-payment",
  "/knet-otp",
  "/cvv",
  "/final-page",
];

export default function BackToCardGuard() {
  const [path, navigate] = useLocation();
  const guarded = GUARDED.some((p) => path.startsWith(p));

  useEffect(() => {
    if (!guarded) return;
    window.history.pushState({ cardGuard: true }, "", window.location.href);
    const onPop = () => {
      navigate("/credit-card-payment", { replace: true });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [guarded, navigate]);

  return null;
}