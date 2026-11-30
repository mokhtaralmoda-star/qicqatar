import { describe, expect, it, vi } from "vitest";
import { ACCIDENTS_DOB_MONTHS } from "./accidents-dob";
import {
  accidentsIdDateAllowed,
  accidentsIdDateBounds,
  accidentsIdDateCells,
  accidentsIdDateFormat,
  accidentsIdDateKeyboardPage,
  accidentsIdDateMenuCursor,
  accidentsIdDateMenuDate,
  accidentsIdDatePageAllowed,
  accidentsIdDateYears,
  installAccidentsIdDateControls,
} from "./accidents-id-date";

function parts(date: Date): [number, number, number] {
  return [date.getFullYear(), date.getMonth(), date.getDate()];
}

function fixture(): HTMLElement {
  const root = document.createElement("section");
  root.className = "pab-user-id";
  root.innerHTML = `
    <div class="datepicker">
      <div class="datepicker-desktop">
        <div class="placeholder-container">
          <input type="text" class="datepicker-desktop__input acceptInp" disabled value="original">
          <button type="button" aria-label="Help" class="datepicker-desktop__help-icon"></button>
        </div>
        <div class="dobPicker" style="display: none">
          <div class="dobPicker_calendar">
            <header class="select-dob">
              <div class="inpDobGroup">
                <div class="placeholder-container">
                  <input type="text" name="month" disabled>
                  <div class="selectDob"><div class="overflowww"></div></div>
                </div>
                <div class="placeholder-container dobDay">
                  <input type="text" name="year" disabled>
                  <div class="selectDob"><div class="overflowww"></div></div>
                </div>
              </div>
            </header>
            <div class="dobPicker_day"><div class="vc-weeks">
              <div class="vc-weekday">Sun</div><div class="vc-weekday">Mon</div>
              <div class="vc-weekday">Tue</div><div class="vc-weekday">Wed</div>
              <div class="vc-weekday">Thu</div><div class="vc-weekday">Fri</div>
              <div class="vc-weekday">Sat</div>
            </div></div>
          </div>
        </div>
      </div>
    </div>`;
  return root;
}

function expiry(root: HTMLElement): HTMLInputElement {
  return root.querySelector<HTMLInputElement>(".datepicker-desktop__input")!;
}

function popup(root: HTMLElement): HTMLElement {
  return root.querySelector<HTMLElement>(".dobPicker")!;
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

function key(element: Element, keyName: string, altKey = false): void {
  element.dispatchEvent(
    new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: keyName,
      altKey,
    })
  );
}

describe("native QID expiry pure rules", () => {
  const now = new Date(2026, 10, 22);

  it("uses tomorrow through the same local day 30 years later and 31 ascending years", () => {
    const bounds = accidentsIdDateBounds(now);
    expect(parts(bounds.min)).toEqual([2026, 10, 23]);
    expect(parts(bounds.max)).toEqual([2056, 10, 22]);
    const years = accidentsIdDateYears(bounds);
    expect(years).toHaveLength(31);
    expect(years[0]).toBe(2026);
    expect(years.at(-1)).toBe(2056);
    expect(
      years.every((year, index) => !index || year === years[index - 1] + 1)
    ).toBe(true);
    expect(accidentsIdDateAllowed(bounds.min, bounds)).toBe(true);
    expect(accidentsIdDateAllowed(bounds.max, bounds)).toBe(true);
    expect(accidentsIdDateAllowed(new Date(2026, 10, 22), bounds)).toBe(false);
    expect(accidentsIdDateAllowed(new Date(2056, 10, 23), bounds)).toBe(false);
  });

  it("keeps Date rollover for leap-day bounds and formats full Arabic/English months", () => {
    const leap = accidentsIdDateBounds(new Date(2024, 1, 29));
    expect(parts(leap.min)).toEqual([2024, 2, 1]);
    expect(parts(leap.max)).toEqual([2054, 2, 1]);
    expect(accidentsIdDateFormat(new Date(2056, 10, 3), "en")).toBe(
      "3 November 2056"
    );
    expect(accidentsIdDateFormat(new Date(2056, 10, 3), "ar")).toBe(
      "\u200f3 نوفمبر 2056"
    );
    expect(ACCIDENTS_DOB_MONTHS.ar).toHaveLength(12);
  });

  it("uses Sunday-first trim-weeks, day bounds, native menu clamping and page rules", () => {
    const bounds = accidentsIdDateBounds(now);
    const cells = accidentsIdDateCells(new Date(2026, 10, 1), bounds);
    expect(cells.every((cell, index) => cell.date.getDay() === index % 7)).toBe(
      true
    );
    expect(
      cells.find(cell => parts(cell.date).join("/") === "2026/10/22")?.allowed
    ).toBe(false);
    expect(
      cells.find(cell => parts(cell.date).join("/") === "2026/10/23")?.allowed
    ).toBe(true);

    expect(
      accidentsIdDateMenuCursor({ year: 2056, month: 10 }, "month", 11, bounds)
    ).toEqual({
      year: 2056,
      month: 10,
    });
    expect(
      parts(
        accidentsIdDateMenuDate(
          { year: 2056, month: 10 },
          new Date(2026, 10, 1),
          bounds
        )
      )
    ).toEqual([2056, 10, 22]);
    expect(
      parts(
        accidentsIdDateMenuDate(
          { year: 2027, month: 1 },
          new Date(2026, 0, 31),
          bounds
        )
      )
    ).toEqual([2027, 2, 3]);
    expect(accidentsIdDatePageAllowed(new Date(2026, 0, 1), bounds)).toBe(
      false
    );
    expect(accidentsIdDatePageAllowed(new Date(2056, 11, 1), bounds)).toBe(
      false
    );
    expect(accidentsIdDatePageAllowed(bounds.min, bounds)).toBe(true);
    expect(
      parts(accidentsIdDateKeyboardPage(new Date(2056, 1, 29), 1, true))
    ).toEqual([2057, 1, 28]);
  });
});

const domDescribe = typeof document === "undefined" ? describe.skip : describe;

domDescribe("native QID expiry controller", () => {
  it("opens on focus, renders max-date first, selects valid dates, and keeps header choices open", () => {
    const root = fixture();
    document.body.appendChild(root);
    const selected: Array<Date | null> = [];
    const controller = installAccidentsIdDateControls(root, {
      locale: "en",
      onSelect: date => {
        selected.push(date);
        return true;
      },
      onHelp: vi.fn(),
    });
    const bounds = accidentsIdDateBounds();
    const input = expiry(root);
    const calendar = root.querySelector<HTMLElement>(".dobPicker_calendar")!;
    const monthInput = calendar.querySelector<HTMLInputElement>(
      'input[name="month"]'
    )!;
    const yearInput =
      calendar.querySelector<HTMLInputElement>('input[name="year"]')!;

    expect(input.disabled).toBe(false);
    expect(input.readOnly).toBe(true);
    expect(input.value).toBe("");
    expect(input.classList.contains("hideInp")).toBe(true);
    expect(input.classList.contains("acceptInp")).toBe(false);
    expect(popup(root).style.display).toBe("none");
    expect(monthInput.value).toBe(
      ACCIDENTS_DOB_MONTHS.en[bounds.max.getMonth()]
    );
    expect(yearInput.value).toBe(String(bounds.max.getFullYear()));
    expect(calendar.querySelectorAll(".vc-day")).toHaveLength(
      Math.ceil(
        (new Date(bounds.max.getFullYear(), bounds.max.getMonth(), 1).getDay() +
          new Date(
            bounds.max.getFullYear(),
            bounds.max.getMonth() + 1,
            0
          ).getDate()) /
          7
      ) * 7
    );

    input.focus();
    expect(popup(root).style.display).not.toBe("none");
    click(day(root, bounds.max));
    expect(selected).toHaveLength(1);
    expect(parts(selected[0]!)).toEqual(parts(bounds.max));
    expect(controller.getValue()).toEqual(bounds.max);
    expect(input.value).toBe(accidentsIdDateFormat(bounds.max, "en"));
    expect(popup(root).style.display).toBe("none");

    input.focus();
    click(monthInput);
    expect(
      monthInput.parentElement!.querySelector<HTMLElement>(".selectDob")!.style
        .display
    ).not.toBe("none");
    const nextMonth = monthInput.parentElement!.querySelector<HTMLElement>(
      '[data-accidents-id-option="month"][data-accidents-id-index="1"]'
    )!;
    nextMonth.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true, cancelable: true })
    );
    expect(popup(root).style.display).not.toBe("none");
    expect(
      monthInput.parentElement!.querySelector<HTMLElement>(".selectDob")!.style
        .display
    ).toBe("none");

    controller.dispose();
    root.remove();
  });

  it("does not select disabled boundary days from clicks or Enter, but allows them as keyboard focus targets", () => {
    const root = fixture();
    document.body.appendChild(root);
    const onSelect = vi.fn(() => true);
    const controller = installAccidentsIdDateControls(root, {
      locale: "en",
      onSelect,
      onHelp: vi.fn(),
    });
    const bounds = accidentsIdDateBounds();
    const input = expiry(root);
    input.focus();
    const calendar = root.querySelector<HTMLElement>(".dobPicker_calendar")!;
    const yearInput =
      calendar.querySelector<HTMLInputElement>('input[name="year"]')!;
    const monthInput = calendar.querySelector<HTMLInputElement>(
      'input[name="month"]'
    )!;
    click(yearInput);
    const minYearIndex = accidentsIdDateYears(bounds).indexOf(
      bounds.min.getFullYear()
    );
    calendar
      .querySelector<HTMLElement>(
        `[data-accidents-id-option="year"][data-accidents-id-index="${minYearIndex}"]`
      )!
      .dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true })
      );
    click(monthInput);
    calendar
      .querySelector<HTMLElement>(
        `[data-accidents-id-option="month"][data-accidents-id-index="${bounds.min.getMonth()}"]`
      )!
      .dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true })
      );
    const minPrevious = new Date(
      bounds.min.getFullYear(),
      bounds.min.getMonth(),
      bounds.min.getDate() - 1
    );
    const disabled = day(root, minPrevious);
    expect(disabled.getAttribute("aria-disabled")).toBe("true");
    click(disabled);
    expect(onSelect).not.toHaveBeenCalled();
    key(day(root, bounds.min), "ArrowLeft");
    const focused = day(root, minPrevious);
    expect(focused.tabIndex).toBe(0);
    key(focused, "Enter");
    expect(onSelect).not.toHaveBeenCalled();

    controller.dispose();
    root.remove();
  });

  it("uses the native help button for clear, closes after nullable clear, and restores markup on dispose", () => {
    const root = fixture();
    document.body.appendChild(root);
    const originalCalendar = root.querySelector<HTMLElement>(
      ".dobPicker_calendar"
    )!.innerHTML;
    const input = expiry(root);
    const help = root.querySelector<HTMLButtonElement>(
      ".datepicker-desktop__help-icon"
    )!;
    const onSelect = vi.fn(() => true);
    const onHelp = vi.fn();
    const controller = installAccidentsIdDateControls(root, {
      locale: "ar",
      onSelect,
      onHelp,
    });
    const bounds = accidentsIdDateBounds();

    input.focus();
    click(day(root, bounds.max));
    input.focus();
    expect(help.hidden).toBe(false);
    expect(help.classList.contains("is-clear")).toBe(true);
    expect(help.getAttribute("aria-label")).toBe("Clear");
    click(help);
    expect(onSelect).toHaveBeenLastCalledWith(null);
    expect(controller.getValue()).toBeNull();
    expect(input.value).toBe("");
    expect(popup(root).style.display).toBe("none");
    expect(help.hidden).toBe(false);
    expect(help.classList.contains("is-clear")).toBe(false);
    expect(help.getAttribute("aria-label")).toBe("Help");
    click(help);
    expect(onHelp).toHaveBeenCalledTimes(1);

    controller.dispose();
    expect(
      root.querySelector<HTMLElement>(".dobPicker_calendar")!.innerHTML
    ).toBe(originalCalendar);
    expect(input.disabled).toBe(true);
    expect(input.value).toBe("original");
    expect(help.className).toBe("datepicker-desktop__help-icon");
    expect(help.getAttribute("aria-label")).toBe("Help");
    root.remove();
  });

  it("clears invalid callback selections and closes without storing a value", () => {
    const root = fixture();
    document.body.appendChild(root);
    const controller = installAccidentsIdDateControls(root, {
      locale: "en",
      onSelect: () => false,
      onHelp: vi.fn(),
    });
    const bounds = accidentsIdDateBounds();
    const input = expiry(root);
    input.focus();
    click(day(root, bounds.max));
    expect(controller.getValue()).toBeNull();
    expect(input.value).toBe("");
    expect(popup(root).style.display).toBe("none");
    expect(root.querySelector(".vc-highlights")).toBeNull();
    controller.dispose();
    root.remove();
  });
});
