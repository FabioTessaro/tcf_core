import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderInField, typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import DatePicker from "./DatePicker.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const flush = async () => {
  await nextTick();
  await nextTick();
};
const days = () => [...document.querySelectorAll<HTMLElement>(".date-calendar-day")];
const focusedDay = () => document.activeElement as HTMLElement;

describe("DatePicker (05.23)", () => {
  it("a typed date is read in the locale's order and stored as ISO", async () => {
    const wrapper = render(DatePicker, { props: { ariaLabel: "Due", modelValue: null } });
    const input = wrapper.get("input");
    // "en" names no region: the portal's default order, day / month / year.
    await typeInto(input.element, "5/12/2026");
    await input.trigger("blur");
    expect(wrapper.emitted("update:modelValue")).toEqual([["2026-12-05"]]);
    await wrapper.setProps({ modelValue: "2026-12-05" });
    expect(input.element.value).toBe("05/12/2026");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("bad dates, limits and unavailable days are errors on the field", async () => {
    const wrapper = renderInField(
      DatePicker,
      null,
      'min="2026-01-01" max="2026-12-31" :is-disabled="(date) => date === \'2026-06-01\'"',
      "Due",
    );
    const input = wrapper.get("input");
    const tryText = async (text: string) => {
      await typeInto(input.element, text);
      await input.trigger("keydown", { key: "Enter" });
      await flush();
      const error = wrapper.find(".form-field-error");
      return error.exists() ? error.text() : "";
    };
    expect(await tryText("banana")).toContain("Use the format");
    expect(await tryText("30/2/2026")).toContain("February has");
    expect(await tryText("1/12/2025")).toContain("or later");
    expect(await tryText("1/1/2027")).toContain("or earlier");
    expect(await tryText("1/6/2026")).toContain("can’t be chosen");
    expect(await tryText("2/6/2026")).toBe("");
    expect(wrapper.value).toBe("2026-06-02");
  });

  it("the calendar opens on the value, moves by keys and picks with Enter", async () => {
    const wrapper = render(DatePicker, { props: { ariaLabel: "Due", modelValue: "2026-12-05" } });
    await wrapper.get(".date-picker-button").trigger("click");
    await flush();
    expect(document.querySelector("[role=grid]")).not.toBeNull();
    expect(focusedDay().getAttribute("aria-label")).toMatch(/December 5/);
    for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"]) {
      focusedDay().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      await flush();
    }
    focusedDay().dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown", bubbles: true }));
    await flush();
    expect(focusedDay().getAttribute("aria-label")).toMatch(/January/);
    focusedDay().dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp", bubbles: true }));
    await flush();
    // Weeks start on Monday, so End lands on Sunday the 6th.
    expect(focusedDay().getAttribute("aria-label")).toMatch(/December 6/);
    focusedDay().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await flush();
    focusedDay().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await flush();
    expect(wrapper.emitted("update:modelValue")).toEqual([["2026-12-13"]]);
    expect(document.querySelector("[role=grid]")).toBeNull();
  });

  it("the month view chooses a month; the arrows change it", async () => {
    const wrapper = render(DatePicker, { props: { ariaLabel: "Due", modelValue: "2026-12-05" } });
    await wrapper.get(".date-picker-button").trigger("click");
    await flush();
    const title = document.querySelector<HTMLElement>(".date-calendar-title");
    expect(title?.textContent).toContain("December 2026");
    document.querySelectorAll<HTMLElement>(".date-calendar-nav").item(1).click();
    await flush();
    expect(title?.textContent).toContain("January 2027");
    title?.click();
    await flush();
    expect(document.querySelectorAll(".date-calendar-month")).toHaveLength(12);
    document.querySelectorAll<HTMLElement>(".date-calendar-month").item(2).click();
    await flush();
    expect(document.querySelector(".date-calendar-title")?.textContent).toContain("March 2027");
  });

  it("a range takes two clicks and draws between them", async () => {
    const wrapper = render(DatePicker, {
      props: {
        ariaLabel: "Stay",
        mode: "range",
        modelValue: { start: "2026-12-05", end: "2026-12-08" },
      },
    });
    expect(wrapper.findAll("input")).toHaveLength(2);
    await wrapper.get(".date-picker-button").trigger("click");
    await flush();
    const day = (n: number) => days().find((cell) => cell.textContent?.trim() === String(n));
    day(10)?.click();
    await flush();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      { start: "2026-12-10", end: null },
    ]);
    day(14)?.click();
    await flush();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      { start: "2026-12-10", end: "2026-12-14" },
    ]);
  });

  it("an end before the start is an error", async () => {
    const wrapper = renderInField(DatePicker, { start: null, end: null }, 'mode="range"', "Stay");
    const [start, end] = wrapper.findAll("input");
    if (!start || !end) return;
    await typeInto(start.element, "12/10/2026");
    await typeInto(end.element, "12/1/2026");
    await end.trigger("blur");
    await flush();
    expect(wrapper.get(".form-field-error").text()).toContain("end is before the start");
  });

  it("time: typed or chosen in the columns", async () => {
    const wrapper = render(DatePicker, {
      props: { ariaLabel: "At", mode: "time", modelValue: "09:15" },
    });
    const input = wrapper.get("input");
    expect(input.element.value).toBe("09:15");
    await typeInto(input.element, "14:30");
    await input.trigger("blur");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["14:30"]);
    await wrapper.setProps({ modelValue: "14:30" });
    await wrapper.get(".date-picker-button").trigger("click");
    await flush();
    const lists = document.querySelectorAll<HTMLElement>("[role=listbox]");
    // A 24-hour clock without a region: hours and minutes, no AM / PM column.
    expect(lists).toHaveLength(2);
    lists.item(1).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await flush();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["14:31"]);
    lists.item(0).dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    await flush();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["23:31"]);
    document.querySelector<HTMLElement>(".date-picker-done")?.click();
    await flush();
    expect(document.querySelector("[role=listbox]")).toBeNull();
  });

  it("datetime stores an instant in the zone and shows the zone", async () => {
    const wrapper = render(DatePicker, {
      props: { ariaLabel: "Starts", mode: "datetime", zone: "Europe/Rome", modelValue: null },
    });
    const [date, time] = wrapper.findAll("input");
    if (!date || !time) return;
    await typeInto(date.element, "5/12/2026");
    await typeInto(time.element, "9:00");
    await time.trigger("blur");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["2026-12-05T08:00:00Z"]);
    await wrapper.setProps({ modelValue: "2026-12-05T08:00:00Z" });
    expect(wrapper.text()).toMatch(/GMT\+1|CET/);
  });

  it("Today picks today; Now sets the time now; both respect the limits", async () => {
    const day = new Date();
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    const wrapper = render(DatePicker, { props: { ariaLabel: "Due", modelValue: null } });
    await wrapper.get(".date-picker-button").trigger("click");
    await flush();
    const quick = () => document.querySelector<HTMLButtonElement>(".date-picker-now");
    expect(quick()?.textContent?.trim()).toBe(tk("common.form.date.today"));
    quick()?.click();
    await flush();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([iso]);
    await wrapper.setProps({ max: "2000-01-01" });
    await wrapper.get(".date-picker-button").trigger("click");
    await flush();
    expect(quick()?.disabled).toBe(true);
    wrapper.unmount();

    const time = render(DatePicker, {
      props: { ariaLabel: "At", mode: "time", modelValue: null, minuteStep: 15 },
    });
    await time.get(".date-picker-button").trigger("click");
    await flush();
    expect(quick()?.textContent?.trim()).toBe(tk("common.form.date.now"));
    quick()?.click();
    await flush();
    const [value] = (time.emitted("update:modelValue")?.at(-1) ?? []) as string[];
    expect(value).toMatch(/^\d{2}:(00|15|30|45)$/);
    time.unmount();
  });

  it("hides Today / Now with showToday false; Done stays for times", async () => {
    const wrapper = render(DatePicker, {
      props: { ariaLabel: "At", mode: "datetime", modelValue: null, showToday: false },
    });
    await wrapper.get(".date-picker-button").trigger("click");
    await flush();
    expect(document.querySelector(".date-picker-now")).toBeNull();
    expect(document.querySelector(".date-picker-done")).not.toBeNull();
    wrapper.unmount();

    const date = render(DatePicker, {
      props: { ariaLabel: "Due", modelValue: null, showToday: false },
    });
    await date.get(".date-picker-button").trigger("click");
    await flush();
    expect(document.querySelector(".date-picker-foot")).toBeNull();
  });
});
