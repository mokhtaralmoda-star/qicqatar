import { describe, expect, it } from "vitest";
import { homeOverlimitModalMarkup } from "./home-property";

describe("home tenant overlimit popup", () => {
  it("renders the source Arabic ModalQC popup", () => {
    const html = homeOverlimitModalMarkup("ar");
    expect(html).toContain(
      'class="ds-modal ds-modal--center ds-modal--rtl rtl"'
    );
    expect(html).toContain(
      "اطلب معاودة الاتصال لتأمين ممتلكاتك التي تتجاوز قيمتها 500,000 ر.ق"
    );
    expect(html).toContain(
      "سنتواصل معك قريباً باستخدام المعلومات التي قدمتها لتوضيح بعض النقاط وإتمام عملية شراء التأمين"
    );
    expect(html).toContain('class="modal-request__actions"');
    expect(html.indexOf("تغيير القيمة")).toBeLessThan(
      html.indexOf("معاودة الاتصال<")
    );
    expect(html).toContain("ds-base-button--secondary");
    expect(html).toContain('class="ds-modal__close-btn"');
    expect(html).not.toContain("ds-modal__footer");
  });
  it("renders the source English copy without RTL", () => {
    const html = homeOverlimitModalMarkup("en");
    expect(html).not.toContain("ds-modal--rtl");
    expect(html).toContain(
      "Request a callback to insure belongings worth over QAR 500,000"
    );
    expect(html).toContain("Change value");
    expect(html).toContain("Call me back");
  });
});
