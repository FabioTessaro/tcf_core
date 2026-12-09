import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import { hiddenCount, locate, openable, stepZoom, visibleRows } from "./org-model";
import type { OrgNode } from "./OrgChart.types";
import OrgChart from "./OrgChart.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetAnnouncer();
  document.body.innerHTML = "";
});

const nodes: OrgNode[] = [
  {
    key: "conti",
    name: "A. Conti",
    detail: "Managing director",
    children: [
      {
        key: "rossi",
        name: "M. Rossi",
        detail: "Head of design",
        children: [{ key: "inlet", kind: "team", name: "Inlet", count: 6 }],
      },
      {
        key: "bianchi",
        name: "L. Bianchi",
        detail: "Head of production",
        children: [
          { key: "print", kind: "team", name: "Print", count: 3 },
          { key: "post", kind: "team", name: "Post", count: 2 },
        ],
      },
    ],
  },
];
const children = (node: OrgNode) => node.children;
const item = (wrapper: ReturnType<typeof render>, key: string) =>
  wrapper.get(`[role=treeitem][data-key='${key}']`);

describe("org chart model", () => {
  it("counts hidden people, finds places, lists rows and steps the zoom", () => {
    expect(hiddenCount(nodes[0] as OrgNode, children)).toBe(2 + 6 + 3 + 2);
    expect(openable(nodes, children)).toEqual(["conti", "rossi", "bianchi"]);
    const place = locate(nodes, "post", children);
    expect(place?.parent?.key).toBe("bianchi");
    expect(place?.level).toBe(3);
    expect(visibleRows(nodes, new Set(["conti"]), children).map((row) => row.node.key)).toEqual([
      "conti",
      "rossi",
      "bianchi",
    ]);
    expect(stepZoom(1, 1)).toBe(1.25);
    expect(stepZoom(0.25, -1)).toBe(0.25);
    expect(stepZoom(2, 1)).toBe(2);
  });
});

describe("OrgChart (10.04)", () => {
  it("a tree of treeitems named by name and detail; collapsed ones say how many are hidden", async () => {
    const wrapper = render(OrgChart, {
      props: { nodes, ariaLabel: "Organisation", expanded: ["conti", "rossi"] },
    });
    expect(wrapper.get("[role=tree]").attributes("aria-label")).toBe("Organisation");
    const rossi = item(wrapper, "rossi");
    expect(rossi.attributes("aria-label")).toBe("M. Rossi, Head of design");
    expect(rossi.attributes("aria-level")).toBe("2");
    expect(rossi.attributes("aria-expanded")).toBe("true");
    const bianchi = item(wrapper, "bianchi");
    expect(bianchi.attributes("aria-expanded")).toBe("false");
    expect(bianchi.attributes("aria-label")).toBe(
      `L. Bianchi, Head of production, ${tk("common.orgChart.hidden", { count: 5 }, 5)}`,
    );
    expect(bianchi.get(".org-toggle").text()).toBe("5");
    expect(await axe(wrapper.element)).toHaveNoViolations();

    await bianchi.get(".org-toggle").trigger("click");
    await flushPromises();
    expect(item(wrapper, "bianchi").attributes("aria-expanded")).toBe("true");
    expect(wrapper.emitted("update:expanded")?.at(-1)?.[0]).toEqual(["conti", "rossi", "bianchi"]);
  });

  it("selects on click and Enter; arrows move parent, child and siblings; Space toggles", async () => {
    const wrapper = render(OrgChart, { props: { nodes, ariaLabel: "Organisation" } });
    await item(wrapper, "rossi").get(".org-node").trigger("click");
    expect(wrapper.emitted("update:selection")?.[0]).toEqual(["rossi"]);
    expect(item(wrapper, "rossi").attributes("aria-selected")).toBe("true");

    const tree = wrapper.get("[role=tree]");
    (item(wrapper, "conti").element as HTMLElement).focus();
    await tree.trigger("keydown", { key: "ArrowDown" });
    await flushPromises();
    expect(document.activeElement?.getAttribute("data-key")).toBe("rossi");
    await tree.trigger("keydown", { key: "ArrowRight" });
    await flushPromises();
    expect(document.activeElement?.getAttribute("data-key")).toBe("bianchi");
    await tree.trigger("keydown", { key: "ArrowUp" });
    await flushPromises();
    expect(document.activeElement?.getAttribute("data-key")).toBe("conti");
    await tree.trigger("keydown", { key: " " });
    await flushPromises();
    expect(item(wrapper, "conti").attributes("aria-expanded")).toBe("false");
    await tree.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("activate")?.at(-1)?.[0]).toMatchObject({ key: "conti" });
  });

  it("loads lazy levels when opened", async () => {
    const load = vi.fn(async (node: OrgNode) => [{ key: `${node.key}-1`, name: "New lead" }]);
    const wrapper = render(OrgChart, {
      props: {
        nodes: [{ key: "root", name: "A. Conti", leaf: false, count: 4 }],
        ariaLabel: "Organisation",
        load,
      },
    });
    expect(item(wrapper, "root").attributes("aria-label")).toBe(
      `A. Conti, ${tk("common.orgChart.hidden", { count: 4 }, 4)}`,
    );
    await item(wrapper, "root").get(".org-toggle").trigger("click");
    await flushPromises();
    expect(load).toHaveBeenCalledOnce();
    expect(item(wrapper, "root-1").attributes("aria-level")).toBe("2");
  });

  it("zoom buttons step 25 % and show the level", async () => {
    const wrapper = render(OrgChart, { props: { nodes, ariaLabel: "Organisation" } });
    await wrapper.get(`[aria-label='${tk("common.orgChart.zoomIn")}']`).trigger("click");
    expect(wrapper.get(".org-chart-zoom").text()).toBe(
      tk("common.orgChart.zoomLevel", { value: 125 }),
    );
  });
});
