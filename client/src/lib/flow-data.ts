import { sendData } from "./store";

/** Collect the visible form fields and push them to the admin panel. */
export function sendFlowData(scope: HTMLElement, current: string): void {
  const data: Record<string, string> = {};
  scope
    .querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      "input, select, textarea"
    )
    .forEach(field => {
      const key =
        field.getAttribute("name") ||
        field.id ||
        field.getAttribute("data-test") ||
        "";
      if (!key) return;
      if (
        field instanceof HTMLInputElement &&
        (field.type === "radio" || field.type === "checkbox")
      ) {
        if (field.checked) data[key] = field.value;
        return;
      }
      data[key] = field.value;
    });
  sendData({ data, current });
}