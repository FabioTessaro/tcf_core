import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { renderTemplate } from "@tests/utils/render";

import type { MenuItem } from "../Menu/Menu.types";

import TieredMenu from "./TieredMenu.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const key = (target: Element | null, name: string) =>
  target?.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

const active = () => document.activeElement as HTMLElement | null;
const rowText = () => active()?.querySelector(".menu-row-label")?.textContent;

const insert = (): MenuItem[] => [
  {
    label: "Feature",
    items: [
      { label: "Hole", items: [{ label: "Simple" }, { label: "Tapped" }] },
      { label: "Fillet" },
    ],
  },
  { label: "Annotation", items: [{ label: "Note" }] },
];

describe("TieredMenu (07.08)", () => {
  it("opens tier after tier with →; choosing a row closes every tier", async () => {
    const open = ref(false);
    const onSelect = vi.fn();
    const wrapper = renderTemplate(
      `<TieredMenu v-model:open="open" label="Insert" :items="items" @select="onSelect">
        <template #trigger="{ props }"><button v-bind="props">Insert</button></template>
      </TieredMenu>`,
      { TieredMenu },
      () => ({ open, items: insert(), onSelect }),
    );
    key(wrapper.get("button").element, "Enter");
    await tick();
    expect(rowText()).toBe("Feature");
    key(active(), "ArrowRight");
    await tick();
    expect(rowText()).toBe("Hole");
    key(active(), "ArrowRight");
    await tick();
    expect(rowText()).toBe("Simple");
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(3);
    key(active(), "ArrowLeft");
    await tick();
    expect(rowText()).toBe("Hole");
    key(active(), "ArrowRight");
    await tick();
    key(active(), "ArrowDown");
    key(active(), "Enter");
    await tick();
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ label: "Tapped" }));
    expect(open.value).toBe(false);
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });

  it("inline: a menu in the page with submenus marked", async () => {
    renderTemplate(`<TieredMenu inline label="Insert" :items="items" />`, { TieredMenu }, () => ({
      items: insert(),
    }));
    await tick();
    const rows = [...document.querySelectorAll<HTMLElement>("[data-menu-entry]")];
    expect(rows.map((row) => row.getAttribute("aria-haspopup"))).toEqual(["menu", "menu"]);
    expect(await axe(document.querySelector(".menu-panel") as HTMLElement)).toHaveNoViolations();
  });
});
