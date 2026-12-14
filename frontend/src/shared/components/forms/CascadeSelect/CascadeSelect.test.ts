import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";

import CascadeSelect from "./CascadeSelect.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const options = [
  {
    value: "eu",
    label: "Europe",
    children: [
      {
        value: "it",
        label: "Italy",
        children: [
          { value: "mi", label: "Milan" },
          { value: "to", label: "Turin" },
        ],
      },
      { value: "fr", label: "France", disabled: true },
    ],
  },
  { value: "us", label: "United States" },
];

const items = () => [...document.querySelectorAll<HTMLElement>("[role=treeitem]")];
const flush = async () => {
  await nextTick();
  await nextTick();
};

describe("CascadeSelect (05.20)", () => {
  it("walks the levels with the arrows and picks a leaf", async () => {
    const wrapper = render(CascadeSelect, {
      props: { ariaLabel: "Site", options, modelValue: null },
    });
    const combo = wrapper.get("[role=combobox]");
    await combo.trigger("keydown", { key: "ArrowDown" });
    await flush();
    expect(combo.attributes("aria-expanded")).toBe("true");
    expect(document.querySelector("[role=tree]")).not.toBeNull();
    // Desktop: the first parent is open; → goes into it.
    await combo.trigger("keydown", { key: "ArrowRight" });
    await flush();
    await combo.trigger("keydown", { key: "ArrowRight" });
    await flush();
    await combo.trigger("keydown", { key: "ArrowDown" });
    await flush();
    await combo.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")).toEqual([["to"]]);
    expect(combo.attributes("aria-expanded")).toBe("false");
  });

  it("shows the whole path of the value; ← goes back up", async () => {
    const wrapper = render(CascadeSelect, {
      props: { ariaLabel: "Site", options, modelValue: "mi" },
    });
    expect(wrapper.get(".cascade-select-name").text()).toContain("Milan");
    const combo = wrapper.get("[role=combobox]");
    await combo.trigger("click");
    await flush();
    expect(
      items()
        .find((item) => item.textContent?.includes("Milan"))
        ?.getAttribute("aria-selected"),
    ).toBe("true");
    await combo.trigger("keydown", { key: "ArrowLeft" });
    await flush();
    expect(combo.attributes("aria-activedescendant")).toBe(
      items().find((item) => item.textContent?.includes("Italy"))?.id,
    );
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("clicks a parent to open it; disabled rows and clearing", async () => {
    const wrapper = render(CascadeSelect, {
      props: { ariaLabel: "Site", options, clearable: true, modelValue: "us", overflow: "extend" },
    });
    await wrapper.get("[role=combobox]").trigger("click");
    await flush();
    items()
      .find((item) => item.textContent?.includes("Europe"))
      ?.click();
    await flush();
    items()
      .find((item) => item.textContent?.includes("France"))
      ?.click();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    items()
      .find((item) => item.textContent?.includes("Italy"))
      ?.dispatchEvent(
        new PointerEvent("pointermove", { pointerType: "mouse", clientX: 40, clientY: 60 }),
      );
    await flush();
    // Hover intent: the level opens only once the pointer has rested 200 ms.
    expect(items().some((item) => item.textContent?.includes("Turin"))).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 250));
    await flush();
    expect(items().some((item) => item.textContent?.includes("Turin"))).toBe(true);
    await wrapper.get(".field-box-clear").trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([null]);
  });

  it("slide: hover only marks a row; a click opens its level", async () => {
    const wrapper = render(CascadeSelect, { props: { ariaLabel: "Site", options } });
    await wrapper.get("[role=combobox]").trigger("click");
    await flush();
    const europe = () => items().find((item) => item.textContent?.includes("Europe"));
    europe()?.dispatchEvent(
      new PointerEvent("pointermove", { pointerType: "mouse", clientX: 40, clientY: 60 }),
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    await flush();
    expect(europe()?.hasAttribute("data-active")).toBe(true);
    expect(items().some((item) => item.textContent?.includes("Italy"))).toBe(false);
    europe()?.click();
    await flush();
    expect(items().some((item) => item.textContent?.includes("Italy"))).toBe(true);
  });
});
