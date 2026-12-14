import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia, renderTemplate } from "@tests/utils/render";

import type { TabItem } from "./Tabs.types";
import Tabs from "./Tabs.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const tabs: TabItem[] = [
  { value: "drawings", label: "Drawings", icon: "description", count: 4 },
  { value: "model", label: "Model" },
  { value: "bom", label: "BOM", disabled: true },
  { value: "history", label: "History" },
];

const key = (name: string) =>
  document.activeElement?.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

function mount(extra = "", list = tabs) {
  const active = ref<string | number>("drawings");
  const onClose = vi.fn();
  const wrapper = renderTemplate(
    `<Tabs v-model="active" label="Part views" :tabs="list" ${extra} @close="onClose">
      <template #drawings>Drawings panel</template>
      <template #panel="{ tab }">{{ tab.label }} panel</template>
    </Tabs>`,
    { Tabs },
    () => ({ active, list, onClose }),
  );
  return { wrapper, active, onClose };
}

describe("Tabs (06.09)", () => {
  it("tablist, tabs and panels are wired; one tab stop", async () => {
    const { wrapper } = mount();
    await nextTick();
    const list = wrapper.get('[role="tablist"]');
    expect(list.attributes("aria-label")).toBe("Part views");
    const [first, second] = wrapper.findAll('[role="tab"]');
    expect(first?.attributes("aria-selected")).toBe("true");
    expect(first?.attributes("tabindex")).toBe("0");
    expect(second?.attributes("tabindex")).toBe("-1");
    const panel = document.getElementById(first?.attributes("aria-controls") ?? "");
    expect(panel?.getAttribute("role")).toBe("tabpanel");
    expect(panel?.textContent).toBe("Drawings panel");
    expect(panel?.getAttribute("aria-labelledby")).toBe(first?.attributes("id"));
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("← → move and activate, skipping disabled tabs; Home End", async () => {
    const { wrapper, active } = mount();
    await nextTick();
    (wrapper.get('[role="tab"]').element as HTMLElement).focus();
    key("ArrowRight");
    expect(active.value).toBe("model");
    key("ArrowRight");
    // BOM is aria-disabled: reachable, not selected.
    expect(document.activeElement?.textContent).toContain("BOM");
    expect(active.value).toBe("model");
    key("End");
    expect(active.value).toBe("history");
    await nextTick();
    expect(wrapper.text()).toContain("History panel");
  });

  it("panels are kept once shown (lazy)", async () => {
    const { wrapper, active } = mount();
    expect(wrapper.findAll('[role="tabpanel"]')).toHaveLength(1);
    active.value = "model";
    await nextTick();
    expect(wrapper.findAll('[role="tabpanel"]')).toHaveLength(2);
  });

  it("contained tabs close with Delete and move to the next", async () => {
    const closable = tabs.map((tab) => ({ ...tab, closable: true, disabled: false }));
    const { wrapper, onClose, active } = mount('variant="contained"', closable);
    await nextTick();
    (wrapper.get('[role="tab"]').element as HTMLElement).focus();
    key("Delete");
    expect(onClose).toHaveBeenCalledWith("drawings");
    expect(active.value).toBe("model");
  });

  it("vertical on phones is a list that opens each section", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const { wrapper } = mount('orientation="vertical"');
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false);
    await wrapper.findAll(".tabs-list-item")[1]?.trigger("click");
    expect(wrapper.text()).toContain("Model panel");
    await wrapper.get(".tabs-back").trigger("click");
    expect(wrapper.findAll(".tabs-list-item")).toHaveLength(4);
  });

  it("phones: 2–3 tabs share the width; swiping changes tab", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const { wrapper, active } = mount("", tabs.slice(0, 2));
    expect(wrapper.get(".tabs").attributes("data-equal")).toBeDefined();
    const panels = wrapper.get(".tabs-panels").element;
    const pointer = (type: string, x: number) =>
      panels.dispatchEvent(
        Object.assign(new Event(type, { bubbles: true }), {
          pointerType: "touch",
          clientX: x,
          clientY: 0,
        }),
      );
    pointer("pointerdown", 300);
    pointer("pointerup", 100);
    expect(active.value).toBe("model");
  });
});
