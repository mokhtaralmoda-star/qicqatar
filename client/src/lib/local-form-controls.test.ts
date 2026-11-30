import { describe, expect, it } from "vitest";
import {
  classifyLocalFormControlDescriptor,
  type LocalFormControlDescriptor,
} from "./local-form-controls";

function classify(
  descriptor: Partial<LocalFormControlDescriptor> &
    Pick<LocalFormControlDescriptor, "tagName">
) {
  return classifyLocalFormControlDescriptor(descriptor);
}

describe("local form-control classification", () => {
  it("keeps ordinary native fields available for local typing and selection", () => {
    expect(classify({ tagName: "input", type: "text", name: "fullName" })).toBe(
      "ordinary"
    );
    expect(
      classify({ tagName: "input", type: "email", id: "companyEmail" })
    ).toBe("ordinary");
    expect(
      classify({
        tagName: "input",
        type: "text",
        dataTest: "fee-input",
        labelText: "Annual tuition fee",
      })
    ).toBe("ordinary");
    expect(classify({ tagName: "textarea", id: "message" })).toBe("ordinary");
    expect(classify({ tagName: "select", name: "product" })).toBe("ordinary");
    expect(classify({ tagName: "input", type: "checkbox" })).toBe("ordinary");
    expect(classify({ tagName: "input", type: "radio" })).toBe("ordinary");
  });

  it("uses only field metadata and associated labels, not unrelated form text", () => {
    expect(
      classify({
        tagName: "input",
        type: "text",
        name: "customerName",
        // An ancestor form's text is intentionally not represented here.
      })
    ).toBe("ordinary");
    expect(
      classify({
        tagName: "input",
        type: "text",
        name: "customerName",
        labelText: "Customer name",
      })
    ).toBe("ordinary");
    expect(
      classify({
        tagName: "input",
        type: "text",
        name: "contact",
        labelText: "Health condition",
      })
    ).toBe("sensitive");
  });

  it("protects authentication, identity, financial, health, and birth fields", () => {
    const sensitive: Array<Partial<LocalFormControlDescriptor>> = [
      { type: "password" },
      { name: "otpCode" },
      { dataTest: "verification-code" },
      { id: "authorizationCode" },
      { id: "qidNumber" },
      { labelText: "Passport number" },
      { ariaLabel: "Credit card number" },
      { name: "cvv" },
      { labelText: "Bank account number" },
      { name: "medicalHistory" },
      { labelText: "Date of birth" },
      { type: "date", name: "dateOfBirth" },
      { id: "qidExpiry" },
    ];

    for (const descriptor of sensitive) {
      expect(
        classify({ tagName: "input", ...descriptor }),
        JSON.stringify(descriptor)
      ).toBe("sensitive");
    }
  });

  it("leaves phone controls to the source-aware phone handler", () => {
    expect(classify({ tagName: "input", type: "tel" })).toBe("phone");
    expect(classify({ tagName: "input", localPhone: true })).toBe("phone");
    expect(
      classify({ tagName: "input", type: "text", name: "mobileNumber" })
    ).toBe("phone");
    expect(
      classify({ tagName: "input", type: "text", labelText: "Phone number" })
    ).toBe("phone");
  });

  it("does not mistake embedded words for sensitive or phone signals", () => {
    expect(classify({ tagName: "input", type: "text", name: "shipping" })).toBe(
      "ordinary"
    );
    expect(classify({ tagName: "input", type: "text", id: "hotelName" })).toBe(
      "ordinary"
    );
  });

  it("does not enable non-input controls or unsupported native input types", () => {
    expect(classify({ tagName: "input", type: "hidden" })).toBe("non-input");
    expect(classify({ tagName: "input", type: "file" })).toBe("non-input");
    expect(classify({ tagName: "input", type: "submit" })).toBe("non-input");
    expect(classify({ tagName: "input", type: "button" })).toBe("non-input");
    expect(classify({ tagName: "input", type: "date" })).toBe("non-input");
    expect(classify({ tagName: "div" })).toBe("non-input");
  });
});
