import { describe, expect, it, vi } from "vitest";
import { ACCIDENTS_DOB_MONTHS } from "./accidents-dob";
import {
  accidentsMemberDateAllowed,
  accidentsMemberDateBounds,
  accidentsMemberDateFormat,
  accidentsMemberDateYears,
  installAccidentsMemberDateControls,
} from "./accidents-members-date";

function parts(date: Date): [number, number, number] {
  return [date.getFullYear(), date.getMonth(), date.getDate()];
}

function fixture(): HTMLElement {
  const root = document.createElement("section");
  root.className = "page-inbound rtl pab-members";
  root.innerHTML = `
    <form class="boxForm_step8">
      <div class="datepicker annual_calendar start_date dob_select">
        <div class="datepicker-desktop">
          <div class="placeholder-container">
            <input type="text" class="mainInp calendarInp datepicker-desktop__input">
            <label>تاريخ الميلاد</label>
          </div>
          <div class="dobPicker" style="display: none">
            <div class="dobPicker_calendar">
              <header class="select-dob">
                <div class="inpDobGroup">
                  <div class="placeholder-container bigInp_centered">
                    <input type="text" name="month" class="mainInp">
                    <div class="selectDob"><div class="overflowww"></div></div>
                  </div>
                  <div class="placeholder-container dobDay">
                    <input type="text" name="year" class="mainInp">
                    <div class="selectDob"><div class="overflowww"></div></div>
                  </div>
                </div>
              </header>
              <div class="dobPicker_day vc-container vc-blue vc-is-expanded">
                <div class="vc-title"></div>
                <div class="vc-weeks">
                  <div class="vc-weekday">الأحد</div><div class="vc-weekday">الاثنين</div>
                  <div class="vc-weekday">الثلاثاء</div><div class="vc-weekday">الأربعاء</div>
                  <div class="vc-weekday">الخميس</div><div class="vc-weekday">الجمعة</div>
                  <div class="vc-weekday">السبت</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>`;
  return root;
}

function input(root: HTMLElement): HTMLInputElement {
  return root.querySelector<HTMLInputElement>(".datepicker-desktop__input")!;
}

function day(root: HTMLElement, date: Date): HTMLSpanElement {
  const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return root.querySelector<HTMLSpanElement>(
    `[data-accidents-id-date="${value}"]`
  )!;
}

function click(element: Element): void {
  element.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true })
  );
}

describe("native member DOB pure rules", () => {
  const now = new Date(2026, 10, 22);

  it("uses today minus 65 years through today and 66 ascending years", () => {
    const bounds = accidentsMemberDateBounds(now);
    expect(parts(bounds.min)).toEqual([1961, 10, 22]);
    expect(parts(bounds.max)).toEqual([2026, 10, 22]);
    const years = accidentsMemberDateYears(bounds);
    expect(years).toHaveLength(66);
    expect(years[0]).toBe(1961);
    expect(years.at(-1)).toBe(2026);
    expect(
      years.every((year, index) => !index || year === years[index - 1] + 1)
    ).toBe(true);
    expect(accidentsMemberDateAllowed(bounds.min, bounds)).toBe(true);
    expect(accidentsMemberDateAllowed(bounds.max, bounds)).toBe(true);
    expect(accidentsMemberDateAllowed(new Date(1961, 10, 21), bounds)).toBe(
      false
    );
    expect(accidentsMemberDateAllowed(new Date(2026, 10, 23), bounds)).toBe(
      false
    );
  });

  it("keeps native JavaScript leap-day rollover and Arabic RLM formatting", () => {
    const leap = accidentsMemberDateBounds(new Date(2024, 1, 29));
    expect(parts(leap.min)).toEqual([1959, 2, 1]);
    expect(parts(leap.max)).toEqual([2024, 1, 29]);
    expect(accidentsMemberDateFormat(new Date(1990, 0, 2), "en")).toBe(
      "2 January 1990"
    );
    expect(accidentsMemberDateFormat(new Date(1990, 0, 2), "ar")).toBe(
      "\u200f2 يناير 1990"
    );
    expect(ACCIDENTS_DOB_MONTHS.ar).toHaveLength(12);
  });
});

const domDescribe = typeof document === "undefined" ? describe.skip : describe;

domDescribe("native member DOB controller", () => {
  it("keeps a blank native hint, uses the member scope, and supports an editing value", () => {
    const root = fixture();
    document.body.appendChild(root);
    const now = new Date();
    const editing = new Date(now.getFullYear() - 10, 0, 2);
    const selected: Array<Date | null> = [];
    const controller = installAccidentsMemberDateControls(root, {
      locale: "ar",
      initialValue: editing,
      onSelect: date => selected.push(date),
    });
    const field = input(root);
    const bounds = accidentsMemberDateBounds(now);

    expect(field.disabled).toBe(false);
    expect(field.readOnly).toBe(true);
    expect(field.classList.contains("hideInp")).toBe(false);
    expect(field.classList.contains("acceptInp")).toBe(false);
    expect(field.value).toBe(accidentsMemberDateFormat(editing, "ar"));
    expect(controller.getValue()).toEqual(editing);
    expect(root.querySelector(".datepicker-desktop__help-icon")).toBeNull();

    field.focus();
    expect(
      root.querySelector<HTMLElement>(".dobPicker")!.style.display
    ).not.toBe("none");
    click(day(root, editing));
    expect(selected).toHaveLength(1);
    expect(parts(selected[0]!)).toEqual(parts(editing));
    expect(controller.getValue()).toEqual(editing);

    controller.reset();
    expect(controller.getValue()).toBeNull();
    expect(field.value).toBe("");
    field.focus();
    click(day(root, bounds.max));
    expect(selected).toHaveLength(2);
    expect(parts(selected[1]!)).toEqual(parts(bounds.max));
    expect(controller.getValue()).toEqual(bounds.max);
    controller.dispose();
    expect(field.value).toBe("");
    expect(field.className).toBe(
      "mainInp calendarInp datepicker-desktop__input"
    );
    root.remove();
  });

  it("keeps QID compatibility isolated from the member selector", () => {
    const root = fixture();
    const callback = vi.fn();
    const controller = installAccidentsMemberDateControls(root, {
      locale: "en",
      onSelect: callback,
    });
    expect(root.querySelector(".pab-user-id .datepicker")).toBeNull();
    expect(controller.getValue()).toBeNull();
    controller.dispose();
  });
});
