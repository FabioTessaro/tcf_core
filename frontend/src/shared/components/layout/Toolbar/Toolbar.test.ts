import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { resetAnnouncer } from "@shared/composables";
import { renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import type { ToolbarGroup } from "./Toolbar.types";
import Toolbar from "./Toolbar.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetAnnouncer();
  document.body.innerHTML = "";
});

const run = vi.fn();
const groups: ToolbarGroup[] = [
  {
    label: "History",
    tools: [
      { label: "Undo", icon: "undo", run },
      { label: "Redo", icon: "redo" },
    ],
  },
  {
    label: "View",
    exclusive: true,
    tools: [
      { label: "List", icon: "list", pressed: true },
      { label: "Grid", icon: "grid_view", pressed: false },
    ],
  },
  { label: "Tools", tools: [{ label: "Measure", icon: "straighten", pressed: false }] },
];

const key = (name: string) =>
  document.activeElement?.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

function mount(selected = ref(0)) {
  const onClear = vi.fn(() => (selected.value = 0));
  const wrapper = renderTemplate(
    `<Toolbar label="Parts" :groups="groups" :selected="selected" @clear="onClear">
      <template #start><input aria-label="Search parts" /></template>
      <template #end><button>New part</button></template>
      <template #contextual><button>Download</button></template>
    </Toolbar>`,
    { Toolbar },
    () => ({ groups, selected, onClear }),
  );
  return { wrapper, selected, onClear };
}

describe("Toolbar (06.10)", () => {
  it("is a labelled toolbar; tools are one tab stop with ← →", async () => {
    const { wrapper } = mount();
    await nextTick();
    expect(wrapper.attributes("role")).toBe("toolbar");
    expect(wrapper.attributes("aria-label")).toBe("Parts");
    const buttons = wrapper.findAll("button").map((b) => b.element as HTMLElement);
    expect(buttons.filter((b) => b.tabIndex === 0)).toHaveLength(1);
    buttons[0]?.focus();
    key("ArrowRight");
    expect(document.activeElement).toBe(buttons[1]);
    // The search field keeps its own tab stop; arrows inside it don't move focus.
    const search = wrapper.get("input").element as HTMLElement;
    search.focus();
    key("ArrowRight");
    expect(document.activeElement).toBe(search);
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("toggle tools are pressed; exclusive groups are radios", async () => {
    const { wrapper } = mount();
    expect(wrapper.get('[aria-label="Measure"]').attributes("aria-pressed")).toBe("false");
    expect(wrapper.get('[role="radiogroup"]').attributes("aria-label")).toBe("View");
    expect(wrapper.get('[aria-label="List"]').attributes("aria-checked")).toBe("true");
    await wrapper.get('[aria-label="Undo"]').trigger("click");
    expect(run).toHaveBeenCalled();
    expect(wrapper.findComponent(Toolbar).emitted("run")?.[0]?.[0]).toMatchObject({
      label: "Undo",
    });
  });

  it("the contextual bar replaces it while rows are selected", async () => {
    const { wrapper, selected, onClear } = mount();
    selected.value = 2;
    await nextTick();
    await nextTick();
    expect(wrapper.text()).toContain(tk("common.selection.count", { count: 2 }, 2));
    expect(wrapper.text()).toContain("Download");
    await wrapper.get(`[aria-label="${tk("common.selection.clear")}"]`).trigger("click");
    expect(onClear).toHaveBeenCalled();
  });
});
