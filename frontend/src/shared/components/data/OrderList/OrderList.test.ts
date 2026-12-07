import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";

import OrderList from "./OrderList.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetAnnouncer();
  document.body.innerHTML = "";
});

const steps = [
  { key: 1, label: "Print build plate" },
  { key: 2, label: "Remove supports" },
  { key: 3, label: "Heat treatment" },
  { key: 4, label: "CNC finishing" },
];
const labels = (value: unknown) => (value as { label: string }[]).map((item) => item.label);
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

describe("OrderList (10.03)", () => {
  it("a listbox; the buttons move the selected item and announce it", async () => {
    const wrapper = render(OrderList, { props: { modelValue: steps, title: "Process steps" } });
    const list = wrapper.get("[role=listbox]");
    expect(list.attributes("aria-describedby")).toBeDefined();
    expect(wrapper.get(".order-list-count").text()).toBe("4");
    await wrapper.findAll("[role=option]").at(2)?.trigger("click");
    expect(wrapper.findAll("[role=option]").at(2)?.attributes("aria-selected")).toBe("true");
    await wrapper.get("[aria-label='Move up']").trigger("click");
    expect(labels(wrapper.emitted("update:modelValue")?.at(-1)?.[0])).toEqual([
      "Print build plate",
      "Heat treatment",
      "Remove supports",
      "CNC finishing",
    ]);
    await frame();
    expect(document.querySelector("[data-announcer=polite]")?.textContent).toBe(
      "Heat treatment moved to position 2 of 4",
    );
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("Ctrl + ↓ moves the focused item", async () => {
    const wrapper = render(OrderList, { props: { modelValue: steps, title: "Process steps" } });
    const list = wrapper.get("[role=listbox]");
    await list.trigger("focus");
    await list.trigger("keydown", { key: "ArrowDown" });
    await list.trigger("keydown", { key: "ArrowDown", ctrlKey: true });
    expect(labels(wrapper.emitted("update:modelValue")?.at(-1)?.[0]).at(2)).toBe("Remove supports");
  });

  it("checkboxes move as a block to the top", async () => {
    const wrapper = render(OrderList, {
      props: { modelValue: steps, title: "Process steps", checkboxes: true },
    });
    const options = wrapper.findAll("[role=option]");
    await options.at(1)?.trigger("click");
    await options.at(3)?.trigger("click");
    await wrapper.get("[aria-label='Move to top']").trigger("click");
    expect(labels(wrapper.emitted("update:modelValue")?.at(-1)?.[0])).toEqual([
      "Remove supports",
      "CNC finishing",
      "Print build plate",
      "Heat treatment",
    ]);
  });

  it("filtering marks matches and turns moving off", async () => {
    const wrapper = render(OrderList, {
      props: { modelValue: steps, title: "Process steps", filter: true },
    });
    await typeInto(wrapper.get("input").element as HTMLInputElement, "in");
    expect(wrapper.findAll("[role=option]")).toHaveLength(2);
    expect(wrapper.find("mark").text()).toBe("in");
    expect(wrapper.text()).toContain("Clear the filter to reorder");
    expect(wrapper.get("[aria-label='Move up']").attributes("disabled")).toBeDefined();
  });
});
