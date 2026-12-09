import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import PickList from "./PickList.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetAnnouncer();
  document.body.innerHTML = "";
});

const source = [
  { key: 1, label: "Print build plate" },
  { key: 2, label: "Remove supports" },
  { key: 3, label: "Heat treatment" },
];
const target = [{ key: 4, label: "CT inspection" }];
const labels = (value: unknown) => (value as { label: string }[]).map((item) => item.label);
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

describe("PickList (10.06)", () => {
  it("two multiselectable listboxes; check, then move selected", async () => {
    const wrapper = render(PickList, { props: { source, target } });
    const lists = wrapper.findAll("[role=listbox]");
    expect(lists).toHaveLength(2);
    expect(lists.at(0)?.attributes("aria-multiselectable")).toBe("true");
    const move = wrapper.get(
      `[aria-label='${tk("common.pickList.moveSelected", { list: tk("common.pickList.selected") })}']`,
    );
    expect(move.attributes("disabled")).toBeDefined();
    await lists.at(0)?.findAll("[role=option]").at(1)?.trigger("click");
    await lists.at(0)?.findAll("[role=option]").at(2)?.trigger("click");
    expect(wrapper.text()).toContain(tk("common.selection.count", { count: 2 }, 2));
    await move.trigger("click");
    expect(labels(wrapper.emitted("update:source")?.at(-1)?.[0])).toEqual(["Print build plate"]);
    expect(labels(wrapper.emitted("update:target")?.at(-1)?.[0])).toEqual([
      "CT inspection",
      "Remove supports",
      "Heat treatment",
    ]);
    await frame();
    expect(document.querySelector("[data-announcer=polite]")?.textContent).toBe(
      tk("common.pickList.moved", { count: 2, list: tk("common.pickList.selected") }, 2),
    );
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("double-click moves one; move all and back all", async () => {
    const wrapper = render(PickList, { props: { source, target } });
    await wrapper.findAll("[role=option]").at(0)?.trigger("dblclick");
    expect(labels(wrapper.emitted("update:target")?.at(-1)?.[0])).toEqual([
      "CT inspection",
      "Print build plate",
    ]);
    await wrapper
      .get(
        `[aria-label='${tk("common.pickList.moveAll", { list: tk("common.pickList.available") })}']`,
      )
      .trigger("click");
    expect(labels(wrapper.emitted("update:source")?.at(-1)?.[0])).toHaveLength(4);
  });

  it("select all checks the visible items; Enter moves the active one; Ctrl + ↑ reorders the chosen list", async () => {
    const wrapper = render(PickList, {
      props: { source, target: [...target, { key: 5, label: "Release" }] },
    });
    await wrapper
      .get(
        `[aria-label='${tk("common.pickList.selectAll", { list: tk("common.pickList.available") })}']`,
      )
      .trigger("click");
    expect(wrapper.findAll("[role=listbox]").at(0)?.findAll("[aria-selected=true]")).toHaveLength(
      3,
    );
    const chosen = wrapper.findAll("[role=listbox]").at(1);
    await chosen?.trigger("focus");
    await chosen?.trigger("keydown", { key: "ArrowDown" });
    await chosen?.trigger("keydown", { key: "ArrowUp", ctrlKey: true });
    expect(labels(wrapper.emitted("update:target")?.at(-1)?.[0])).toEqual([
      "Release",
      "CT inspection",
    ]);
    await chosen?.trigger("keydown", { key: "Enter" });
    expect(labels(wrapper.emitted("update:source")?.at(-1)?.[0])).toContain("Release");
  });
});
