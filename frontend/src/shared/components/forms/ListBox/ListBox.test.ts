import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import ListBox from "./ListBox.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Bravo" },
  { value: "c", label: "Charlie", disabled: true },
  { value: "d", label: "Delta" },
];

describe("ListBox (05.22)", () => {
  it("single: moving is choosing, typeahead too", async () => {
    const wrapper = render(ListBox, { props: { ariaLabel: "Code", options, modelValue: "a" } });
    const list = wrapper.get("[role=listbox]");
    await list.trigger("focus");
    expect(list.attributes("aria-activedescendant")).toBe(
      wrapper.findAll("[role=option]").at(0)?.attributes("id"),
    );
    await list.trigger("keydown", { key: "ArrowDown" });
    await list.trigger("keydown", { key: " " });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["b"]);
    await list.trigger("keydown", { key: "d" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["d"]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("multiple: toggles, Shift-click selects a range skipping disabled, highlight-only shows a count that clears", async () => {
    const wrapper = render(ListBox, {
      props: { ariaLabel: "Codes", options, multiple: true, checkboxes: false, modelValue: [] },
    });
    const rows = wrapper.findAll("[role=option]");
    await rows.at(0)?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["a"]]);
    await wrapper.setProps({ modelValue: ["a"] });
    await rows.at(3)?.trigger("click", { shiftKey: true });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["a", "b", "d"]]);
    await wrapper.setProps({ modelValue: ["a", "b", "d"] });
    expect(wrapper.get(".list-box-count").text()).toContain(
      tk("common.form.select.selected", { count: 3 }),
    );
    await wrapper.get(".list-box-clear").trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[]]);
  });

  it("the filter narrows the list and keeps the keys", async () => {
    const wrapper = render(ListBox, {
      props: { ariaLabel: "Code", options, filter: true, modelValue: null },
    });
    const filter = wrapper.get(".list-box-filter-input");
    await typeInto(filter.element as HTMLInputElement, "ta");
    expect(wrapper.findAll("[role=option]")).toHaveLength(1);
    await filter.trigger("focus");
    await filter.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["d"]);
    await typeInto(filter.element as HTMLInputElement, "zzz");
    expect(wrapper.find(".list-box-empty").exists()).toBe(true);
  });
});
