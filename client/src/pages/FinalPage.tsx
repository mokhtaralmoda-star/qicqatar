import { useEffect } from "react";
import PageLayout from "@/components/layout/PageLayout";
import { Button } from "@/components/ui/button";
import { adminLastMessage, navigateToPage } from "@/lib/store";
import "./final-page.css";

export default function FinalPage() {
  // Emit page enter
  useEffect(() => {
    navigateToPage("الصفحة النهائية");
  }, []);

  return (
    <PageLayout variant="default">
      <div className="fin-card">
        {/* Success Icon */}
        <div className="fin-head">
          <div className="fin-icon-wrap">
            <svg
              className="fin-icon"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h1 className="fin-title">تم بنجاح!</h1>
        </div>

        {/* Message */}
        {adminLastMessage.value ? (
          <div className="fin-admin-message">
            <p>
              {adminLastMessage.value}
            </p>
          </div>
        ) : (
          <div className="fin-message">
            <p>
              تمت معالجة طلبك بنجاح. سيتم التواصل معك قريباً.
            </p>
            <div className="fin-note">
              <h3>ملاحظة:</h3>
              <p>
                يرجى الاحتفاظ برقم الطلب للمتابعة. سيتم إرسال تفاصيل الطلب إلى بريدك الإلكتروني ورقم جوالك المسجل.
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="fin-actions">
          <Button
            onClick={() => (window.location.href = "/")}
            className="fin-home"
            size="lg"
          >
            العودة للصفحة الرئيسية
          </Button>
          
          <Button
            onClick={() => window.print()}
            variant="outline"
            className="fin-print"
            size="lg"
          >
            طباعة الصفحة
          </Button>
        </div>

        {/* Contact Info */}
        <div className="fin-contact">
          <p>
            للاستفسارات والدعم الفني
          </p>
          <div>
            <a
              href="tel:920000000"
              className="fin-phone"
            >
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              920000000
            </a>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
