import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useSignalEffect } from "@preact/signals-react";
import PageLayout from "@/components/layout/PageLayout";
import WaitingOverlay, { waitingCardInfo } from "@/components/WaitingOverlay";
import { Button } from "@/components/ui/button";
import { sendData, cardAction, navigateToPage, waitingMessage } from "@/lib/store";

export default function BankAppVerification() {
  const [, navigate] = useLocation();
  const [error, setError] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [rejected, setRejected] = useState(false);
  const paymentData = JSON.parse(localStorage.getItem("paymentData") || "{}");
  const cardLast4 = paymentData.cardLast4 || "****";
  const totalAmount = localStorage.getItem("Total") || paymentData.totalPaid || "0.000";
  const cardInfo = waitingCardInfo.value || { bankName: paymentData.bankName || "", bankLogo: paymentData.bankLogo || "" };

  useEffect(() => { navigateToPage("تطبيق البنك"); }, []);

  useSignalEffect(() => {
    const a = cardAction.value;
    if (!a) return;
    if (a.action === "reject") {
      setRejected(true);
      setError(true);
      setIsWaiting(false);
    } else if (a.action === "otp") {
      waitingMessage.value = "";
      setIsWaiting(false);
      navigate("/otp-verification");
    } else if (a.action === "atm") {
      waitingMessage.value = "";
      setIsWaiting(false);
      navigate("/atm-password");
    }
    cardAction.value = null;
  });

  const handleApprove = () => {
    setError(false);
    const label = rejected ? "طلب إشعار جديد" : "تطبيق البنك";
    setRejected(false);
    setIsWaiting(true);
    navigateToPage(label);
    sendData({ current: label, nextPage: "الصفحة النهائية", waitingForAdminResponse: true });
  };

  return (
    <PageLayout variant="default">
      <WaitingOverlay />
      <div className="bg-white rounded-2xl shadow-xl" style={{ padding: "24px", width: "100%", maxWidth: "448px", margin: "0 auto", boxSizing: "border-box" }}>
        <div className="text-center" style={{ marginBottom: "20px" }}>
          <h1 className="text-xl font-bold text-gray-800" style={{ marginBottom: "4px", fontSize: "20px", fontWeight: 700 }}>تأكيد العملية</h1>
          <h2 className="text-2xl font-bold" style={{ color: "#6d5bd0", marginBottom: "8px", fontSize: "24px", fontWeight: 700 }}>تطبيق البنك</h2>
          <p style={{ fontSize: "14px", color: "#4b5563" }}>يرجى فتح تطبيق البنك والموافقة على عملية الدفع</p>
        </div>
        {cardInfo.bankLogo && (
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "20px" }}><img src={cardInfo.bankLogo} alt={cardInfo.bankName || "Bank"} style={{ height: "40px", objectFit: "contain" }} /></div>
        )}
        <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "10px", padding: "16px", marginBottom: "20px", fontSize: "14px", lineHeight: "1.9", color: "#374151", textAlign: "right" }}>
          <p>تم إرسال طلب الموافقة إلى تطبيق البنك للبطاقة المنتهية بـ <span className="font-bold" style={{ fontWeight: 700 }} dir="ltr">{cardLast4}</span> بمبلغ <span style={{ fontWeight: 700 }}>{totalAmount} ر.ق</span>.</p>
          <p style={{ marginTop: "8px" }}>افتح تطبيق البنك واختر الإشعار الظاهر ثم اضغط موافقة، وبعد الانتهاء اضغط الزر بالأسفل.</p>
        </div>
        {!rejected && (
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "16px" }}><div className="animate-spin" style={{ width: "40px", height: "40px", border: "4px solid #8b5cf6", borderTopColor: "transparent", borderRadius: "9999px" }}></div></div>
        )}
        {error && <p style={{ color: "#ef4444", fontSize: "14px", textAlign: "center", fontWeight: 500, marginBottom: "14px" }}>لم تتم الموافقة على العملية، يرجى المحاولة مرة أخرى.</p>}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <Button className="w-full text-sm" style={{ height: "44px", width: "100%" }} onClick={handleApprove} disabled={isWaiting}>{isWaiting ? "جاري التحقق..." : rejected ? "طلب إشعار جديد" : "تمت الموافقة"}</Button>
          <Button variant="outline" className="w-full text-sm" style={{ height: "44px", width: "100%" }} onClick={() => window.history.back()}>إلغاء</Button>
        </div>
      </div>
      </div>
    </PageLayout>
  );
}
