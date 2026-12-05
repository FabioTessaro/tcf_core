import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderInField, typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";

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
    await typeInto(input.element, "12/5/2026");
    await input.trigger("blur");
    expect(wrapper.emitted("update:modelValue")).toEqual([["2026-12-05"]]);
    await wrapper.setProps({ modelValue: "2026-12-05" });
    expect(input.element.value).toBe("12/05/2026");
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
    expect(await tryText("2/30/2026")).toContain("February has");
    expect(await tryText("12/1/2025")).toContain("or later");
    expect(await tryText("1/1/2027")).toContain("or earlier");
    expect(await tryText("6/1/2026")).toContain("can’t be chosen");
    expect(await tryText("6/2/2026")).toBe("");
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
    expect(focusedDay().getAttribute("aria-label")).toMatch(/December 5/);
    focusedDay().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await flush();
    focusedDay().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await flush();
    expect(wrapper.emitted("update:modelValue")).toEqual([["2026-12-12"]]);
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
    expect(input.element.value).toMatch(/9:15/);
    await typeInto(input.element, "2:30 PM");
    await input.trigger("blur");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["14:30"]);
    await wrapper.setProps({ modelValue: "14:30" });
    await wrapper.get(".date-picker-button").trigger("click");
    await flush();
    const lists = document.querySelectorAll<HTMLElement>("[role=listbox]");
    expect(lists).toHaveLength(3);
    lists.item(1).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await flush();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["14:45"]);
    lists.item(2).querySelectorAll<HTMLElement>("[role=option]").item(0).click();
    await flush();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["02:45"]);
    lists.item(0).dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    await flush();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["11:45"]);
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
    await typeInto(date.element, "12/5/2026");
    await typeInto(time.element, "9:00 AM");
    await time.trigger("blur");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["2026-12-05T08:00:00Z"]);
    await wrapper.setProps({ modelValue: "2026-12-05T08:00:00Z" });
    expect(wrapper.text()).toMatch(/GMT\+1|CET/);
  });
});
