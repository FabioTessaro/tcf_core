import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import type { TreeNode } from "@shared/components/data/Tree";
import { typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import TreeSelect from "./TreeSelect.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const nodes: TreeNode[] = [
  {
    key: "intake",
    label: "Intake",
    children: [
      { key: "plenum", label: "Plenum" },
      { key: "runners", label: "Runners" },
    ],
  },
  { key: "exhaust", label: "Exhaust", children: [{ key: "manifold", label: "Manifold" }] },
];

describe("TreeSelect (05.21)", () => {
  it("a combobox with a tree popup; any level can be chosen", async () => {
    const wrapper = render(TreeSelect, {
      props: { ariaLabel: "System", nodes, filter: false, modelValue: null },
    });
    const field = wrapper.get("[role=combobox]");
    expect(field.attributes("aria-haspopup")).toBe("tree");
    await field.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(field.attributes("aria-expanded")).toBe("true");
    expect(document.querySelector("[role=tree]")).not.toBeNull();
    // The first row is active; Enter chooses the parent itself.
    await field.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["intake"]);
    await wrapper.setProps({ modelValue: "intake" });
    expect(field.text()).toBe("Intake");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("multiple: a parent checks its children; the field names the highest node and the count", async () => {
    const wrapper = render(TreeSelect, {
      props: {
        ariaLabel: "Systems",
        nodes,
        multiple: true,
        modelValue: ["plenum", "runners", "intake"],
      },
    });
    const field = wrapper.get("[role=combobox]");
    expect(field.text()).toContain("Intake");
    expect(field.text()).not.toContain("Plenum");
    expect(field.text()).toContain(tk("common.selection.count", { count: 3 }, 3));
    await field.trigger("click");
    await nextTick();
    const exhaust = [...document.querySelectorAll<HTMLElement>("[role=treeitem]")].find((row) =>
      row.textContent?.includes("Exhaust"),
    );
    exhaust?.querySelector<HTMLElement>(".tree-check")?.click();
    expect(wrapper.emitted("update:modelValue")?.at(-1)?.[0]).toEqual(
      expect.arrayContaining(["intake", "plenum", "runners", "exhaust", "manifold"]),
    );
  });

  it("search shows matches with their ancestors", async () => {
    const wrapper = render(TreeSelect, { props: { ariaLabel: "System", nodes, modelValue: null } });
    await wrapper.get("[role=combobox]").trigger("click");
    await nextTick();
    const search = document.querySelector<HTMLInputElement>(".tree-select-search-input");
    expect(document.activeElement).toBe(search);
    await typeInto(search as HTMLInputElement, "mani");
    const rows = [...document.querySelectorAll("[role=treeitem]")].map((row) =>
      row.textContent?.trim(),
    );
    expect(rows).toEqual(["Exhaust", "Manifold"]);
  });
});
