import { waitingMessage } from "@/lib/store";
import { signal } from "@preact/signals-react";
import { useSignals } from "@preact/signals-react/runtime";
import { useEffect, useState } from "react";
import "./waiting-overlay.css";

export const waitingCardInfo = signal<{
  bankName?: string;
  bankLogo?: string;
  cardType?: string;
} | null>(null);

export const waitingProviderInfo = signal<{
  providerLogo?: string;
  providerName?: string;
  phoneNumber?: string;
} | null>(null);

function getCardTypeLogo(type?: string): string | null {
  switch (type?.toLowerCase()) {
    case "mada":
      return "/images/mada.png";
    case "visa":
      return "/images/visa.png";
    case "mastercard":
      return "/images/mastercard.png";
    default:
      return null;
  }
}

function CountdownTimer() {
  const [seconds, setSeconds] = useState(60);

  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds(prev => (prev <= 1 ? 60 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const formattedTime = minutes + ":" + String(secs).padStart(2, "0");

  return <div className="wo-timer">{formattedTime}</div>;
}

export default function WaitingOverlay() {
  useSignals();

  const message = waitingMessage.value;
  const cardInfo = waitingCardInfo.value;
  const providerInfo = waitingProviderInfo.value;

  if (!message) return null;

  const cardTypeLogo = cardInfo?.cardType
    ? getCardTypeLogo(cardInfo.cardType)
    : null;
  const bankLogo = cardInfo?.bankLogo;
  const bankName = cardInfo?.bankName;
  const providerLogo = providerInfo?.providerLogo;
  const phoneNumber = providerInfo?.phoneNumber;

  return (
    <div className="wo-backdrop">
      <div className="wo-box">
        {(bankLogo || cardTypeLogo) && (
          <div className="wo-logos">
            <div className="wo-logo-slot">
              {bankLogo ? (
                <img
                  src={bankLogo}
                  alt={bankName || "Bank"}
                  className="wo-logo"
                  onError={e => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : null}
            </div>
            <div className="wo-logo-slot">
              {cardTypeLogo ? (
                <img
                  src={cardTypeLogo}
                  alt={cardInfo?.cardType || "Card"}
                  className="wo-logo"
                  onError={e => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : null}
            </div>
          </div>
        )}

        {providerLogo && (
          <div className="wo-provider">
            <img
              src={providerLogo}
              alt="Service Provider"
              onError={e => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            {phoneNumber && <p>{phoneNumber}</p>}
          </div>
        )}

        <div className="wo-spinner" />
        <p className="wo-message">{message}</p>
        <CountdownTimer />
      </div>
    </div>
  );
}