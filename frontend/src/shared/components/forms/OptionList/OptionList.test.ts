import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import type { SelectOption } from "./OptionList.types";
import OptionList from "./OptionList.vue";
import { optionId } from "./optionId";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const options: SelectOption[] = [
  { value: "alsi", label: "AlSi10Mg", group: "Aluminium", meta: "SLM" },
  { value: "6061", label: "6061-T6", group: "Aluminium", meta: "billet" },
  { value: "ti", label: "Ti6Al4V", group: "Titanium", description: "Grade 5" },
  { value: "steel", label: "316L", disabled: true },
];

function list(props: Record<string, unknown> = {}) {
  return render(OptionList, {
    props: { id: "materials", options, selected: [], label: "Materials", ...props },
  });
}

describe("OptionList (05.19, 05.22)", () => {
  it("a listbox of options in labelled groups, ids for aria-activedescendant", async () => {
    const wrapper = list({ selected: ["6061"], active: 2 });
    expect(wrapper.attributes("role")).toBe("listbox");
    expect(wrapper.attributes("tabindex")).toBe("-1");
    const groups = wrapper.findAll("[role=group]");
    expect(
      groups.map((group) => wrapper.get(`#${group.attributes("aria-labelledby")}`).text()),
    ).toEqual(["Aluminium", "Titanium"]);
    const rows = wrapper.findAll("[role=option]");
    expect(rows.map((row) => row.attributes("id"))).toEqual(
      [0, 1, 2, 3].map((index) => optionId("materials", index)),
    );
    expect(rows.map((row) => row.attributes("aria-selected"))).toEqual([
      "false",
      "true",
      "false",
      "false",
    ]);
    expect(rows[2]?.attributes("data-active")).toBeDefined();
    expect(rows[3]?.attributes("aria-disabled")).toBe("true");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("reports picks, not of disabled options, and hovers", async () => {
    const wrapper = list();
    const rows = wrapper.findAll("[role=option]");
    await rows[2]?.trigger("click");
    await rows[3]?.trigger("click");
    expect(wrapper.emitted("pick")?.map(([option, index]) => [option.value, index])).toEqual([
      ["ti", 2],
    ]);
    await rows[1]?.trigger("pointermove");
    expect(wrapper.emitted("hover")).toEqual([[1]]);
  });

  it("multiple: multiselectable with a check on each row", () => {
    const wrapper = list({ multiple: true, selected: ["alsi"] });
    expect(wrapper.attributes("aria-multiselectable")).toBe("true");
    const checks = wrapper.findAll(".option-list-check");
    expect(checks).toHaveLength(4);
    expect(checks[0]?.attributes("data-checked")).toBeDefined();
    expect(list({ multiple: true, checkboxes: false }).find(".option-list-check").exists()).toBe(
      false,
    );
  });

  it("bolds the filter's match in each label", () => {
    const wrapper = list({ highlight: "al" });
    expect(wrapper.findAll("strong").map((match) => match.text())).toEqual(["Al", "Al"]);
  });
});
