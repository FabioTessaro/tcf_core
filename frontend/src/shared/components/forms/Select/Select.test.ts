import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Select from "./Select.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

const parts = [
  { value: "inlet", label: "Inlet" },
  { value: "outlet", label: "Outlet" },
  { value: "plenum", label: "Plenum", disabled: true },
  { value: "damper", label: "Damper" },
];
const many = Array.from({ length: 12 }, (_, index) => ({
  value: index,
  label: `Valve ${String(index).padStart(2, "0")}`,
}));

const options = () => [...document.querySelectorAll<HTMLElement>("[role=option]")];
const flush = async () => {
  await nextTick();
  await nextTick();
};

describe("Select (05.19)", () => {
  it("opens with the keyboard, moves and picks with Enter", async () => {
    const wrapper = render(Select, {
      props: { ariaLabel: "Part", options: parts, modelValue: null },
    });
    const combo = wrapper.get("[role=combobox]");
    expect(combo.attributes("aria-expanded")).toBe("false");
    await combo.trigger("keydown", { key: "ArrowDown" });
    await flush();
    expect(combo.attributes("aria-expanded")).toBe("true");
    expect(options()).toHaveLength(4);
    expect(combo.attributes("aria-activedescendant")).toBe(options().at(0)?.id);
    await combo.trigger("keydown", { key: "ArrowDown" });
    await combo.trigger("keydown", { key: "Enter" });
    await flush();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["outlet"]);
    expect(wrapper.emitted("change")).toHaveLength(1);
    expect(combo.attributes("aria-expanded")).toBe("false");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("closed, typing picks the next match; Escape closes the menu", async () => {
    const wrapper = render(Select, {
      props: { ariaLabel: "Part", options: parts, modelValue: null },
    });
    const combo = wrapper.get("[role=combobox]");
    await combo.trigger("keydown", { key: "d" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["damper"]);
    await combo.trigger("click");
    await flush();
    expect(options().length).toBeGreaterThan(0);
    (combo.element as HTMLElement).focus();
    combo.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flush();
    expect(combo.attributes("aria-expanded")).toBe("false");
  });

  it("multiple: chips, remove, Backspace removes the last, +n past three", async () => {
    const wrapper = render(Select, {
      props: {
        ariaLabel: "Parts",
        options: parts,
        multiple: true,
        modelValue: ["inlet", "outlet"],
      },
    });
    expect(wrapper.findAll(".select-chip")).toHaveLength(2);
    await wrapper.get(".select-chip-remove").trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["outlet"]]);
    await wrapper.get("[role=combobox]").trigger("keydown", { key: "Backspace" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["inlet"]]);
    await wrapper.setProps({ options: many, modelValue: [0, 1, 2, 3, 4] });
    expect(wrapper.get(".select-more").text()).toBe("+2");
    await wrapper.get("[role=combobox]").trigger("click");
    await flush();
    options().at(5)?.click();
    await flush();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[0, 1, 2, 3, 4, 5]]);
  });

  it("ten or more options get a filter in the panel; no match says so", async () => {
    const wrapper = render(Select, {
      props: { ariaLabel: "Valve", options: many, modelValue: null },
    });
    await wrapper.get("[role=combobox]").trigger("click");
    await flush();
    const filter = document.querySelector<HTMLInputElement>(".select-filter-input");
    expect(filter).not.toBeNull();
    if (!filter) return;
    await typeInto(filter, "07");
    expect(options()).toHaveLength(1);
    await typeInto(filter, "zzz");
    expect(document.body.textContent).toContain(tk("common.form.select.noMatches"));
  });

  it("creatable offers to create what was typed; remote searches after a pause", async () => {
    vi.useFakeTimers();
    const wrapper = render(Select, {
      props: {
        ariaLabel: "Tag",
        options: parts,
        filter: "field",
        creatable: true,
        remote: true,
        modelValue: null,
      },
    });
    const input = wrapper.get("input[role=combobox]");
    await typeInto(input.element as HTMLInputElement, "Bypass");
    await flush();
    vi.advanceTimersByTime(300);
    expect(wrapper.emitted("search")?.at(-1)).toEqual(["Bypass"]);
    expect(options().at(-1)?.textContent).toContain(
      tk("common.form.select.create", { value: "Bypass" }),
    );
    await input.trigger("keydown", { key: "End" });
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("create")).toEqual([["Bypass"]]);
  });

  it("clearable clears; disabled options cannot be picked", async () => {
    const wrapper = render(Select, {
      props: { ariaLabel: "Part", options: parts, clearable: true, modelValue: "inlet" },
    });
    await wrapper.get(".field-box-clear").trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([null]);
    await wrapper.get("[role=combobox]").trigger("click");
    await flush();
    options().at(2)?.click();
    expect(wrapper.emitted("update:modelValue")).toHaveLength(1);
  });
});
