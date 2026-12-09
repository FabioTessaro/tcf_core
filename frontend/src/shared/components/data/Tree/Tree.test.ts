import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Tree from "./Tree.vue";
import type { TreeNode } from "./Tree.types";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const nodes: TreeNode[] = [
  {
    key: "intake",
    label: "Intake",
    children: [
      {
        key: "plenum",
        label: "Plenum",
        children: [
          { key: "0420", label: "INL-0420", icon: "view_in_ar" },
          { key: "0425", label: "INL-0425", icon: "view_in_ar" },
        ],
      },
      { key: "runners", label: "Runners", children: [{ key: "0431", label: "INL-0431" }] },
    ],
  },
  { key: "exhaust", label: "Exhaust", children: [{ key: "0412", label: "EXH-0412" }] },
  { key: "brakes", label: "Brakes", leaf: false },
];

const items = (wrapper: ReturnType<typeof render>) => wrapper.findAll("[role=treeitem]");

describe("Tree (10.08)", () => {
  it("is a tree of treeitems with level, set position and expanded state", async () => {
    const wrapper = render(Tree, {
      props: { nodes, ariaLabel: "Parts", expanded: ["intake"] },
    });
    const tree = wrapper.get("[role=tree]");
    expect(tree.attributes("aria-label")).toBe("Parts");
    const rows = items(wrapper);
    expect(rows.map((row) => row.text())).toEqual([
      "Intake",
      "Plenum",
      "Runners",
      "Exhaust",
      "Brakes",
    ]);
    expect(rows.at(1)?.attributes()).toMatchObject({
      "aria-level": "2",
      "aria-posinset": "1",
      "aria-setsize": "2",
      "aria-expanded": "false",
    });
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("keys: → opens then goes to the first child, ← closes then goes to the parent, Enter selects", async () => {
    const wrapper = render(Tree, { props: { nodes, ariaLabel: "Parts" } });
    const tree = wrapper.get("[role=tree]");
    await tree.trigger("focus");
    expect(tree.attributes("aria-activedescendant")).toBe(items(wrapper).at(0)?.attributes("id"));
    await tree.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:expanded")?.at(-1)).toEqual([["intake"]]);
    await tree.trigger("keydown", { key: "ArrowRight" });
    expect(tree.attributes("aria-activedescendant")).toContain("plenum");
    await tree.trigger("keydown", { key: "ArrowLeft" });
    expect(tree.attributes("aria-activedescendant")).toContain("intake");
    await tree.trigger("keydown", { key: "ArrowLeft" });
    expect(wrapper.emitted("update:expanded")?.at(-1)).toEqual([[]]);
    await tree.trigger("keydown", { key: "ArrowDown" });
    await tree.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:selection")?.at(-1)).toEqual(["exhaust"]);
    expect(wrapper.emitted("activate")).toHaveLength(1);
    // * opens every sibling; typing jumps.
    await tree.trigger("keydown", { key: "*" });
    expect(wrapper.emitted("update:expanded")?.at(-1)?.[0]).toEqual(
      expect.arrayContaining(["intake", "exhaust"]),
    );
    await tree.trigger("keydown", { key: "b" });
    expect(tree.attributes("aria-activedescendant")).toContain("brakes");
  });

  it("the chevron opens, the label selects (aria-selected)", async () => {
    const wrapper = render(Tree, { props: { nodes, ariaLabel: "Parts", selection: "exhaust" } });
    expect(items(wrapper).at(1)?.attributes("aria-selected")).toBe("true");
    await wrapper.get(".tree-toggle").trigger("click");
    expect(wrapper.emitted("update:expanded")?.at(-1)).toEqual([["intake"]]);
    expect(wrapper.emitted("update:selection")).toBeUndefined();
    await items(wrapper).at(0)?.trigger("click");
    expect(wrapper.emitted("update:selection")?.at(-1)).toEqual(["intake"]);
  });

  it("checkboxes: a parent checks its children; partly checked is mixed", async () => {
    const wrapper = render(Tree, {
      props: {
        nodes,
        ariaLabel: "Parts",
        selectionMode: "checkbox",
        selection: ["0420"],
        expanded: ["intake", "plenum"],
      },
    });
    expect(wrapper.get("[role=tree]").attributes("aria-multiselectable")).toBe("true");
    const rows = items(wrapper);
    expect(rows.at(0)?.attributes("aria-checked")).toBe("mixed");
    expect(rows.at(1)?.attributes("aria-checked")).toBe("mixed");
    expect(rows.at(2)?.attributes("aria-checked")).toBe("true");
    await rows.at(1)?.get(".tree-check").trigger("click");
    expect(wrapper.emitted("update:selection")?.at(-1)?.[0]).toEqual(
      expect.arrayContaining(["plenum", "0420", "0425"]),
    );
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("lazy: loads on opening; a failure retries in place", async () => {
    let fail = true;
    const load = async () => {
      if (fail) throw new Error("offline");
      return [{ key: "0207", label: "BRK-0207" }];
    };
    const wrapper = render(Tree, { props: { nodes, ariaLabel: "Parts", load } });
    await items(wrapper).at(2)?.get(".tree-toggle").trigger("click");
    await flushPromises();
    expect(wrapper.text()).toContain(tk("common.tree.failed"));
    fail = false;
    await wrapper.get(".tree-retry").trigger("click");
    await flushPromises();
    expect(items(wrapper).map((row) => row.text())).toContain("BRK-0207");
  });

  it("filter: matches keep their parents open and are marked", async () => {
    const wrapper = render(Tree, { props: { nodes, ariaLabel: "Parts", filter: true } });
    await typeInto(wrapper.get("input").element as HTMLInputElement, "04");
    const labels = items(wrapper).map((row) => row.text());
    expect(labels).toEqual([
      "Intake",
      "Plenum",
      "INL-0420",
      "INL-0425",
      "Runners",
      "INL-0431",
      "Exhaust",
      "EXH-0412",
    ]);
    expect(wrapper.findAll("mark").at(0)?.text()).toBe("04");
    await typeInto(wrapper.get("input").element as HTMLInputElement, "zzz");
    expect(wrapper.text()).toContain(tk("common.tree.noMatches", { query: "zzz" }));
  });
});
