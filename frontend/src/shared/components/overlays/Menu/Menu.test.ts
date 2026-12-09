import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia, renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import type { MenuItem } from "./Menu.types";
import { filterItems } from "./menu-model";
import Menu from "./Menu.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const key = (target: Element | null, name: string, init: KeyboardEventInit = {}) =>
  target?.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }),
  );

/** A pointer click (detail 1); element.click() reads as the keyboard's. */
const pointerClick = (target: Element | null | undefined) =>
  target?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));

const active = () => document.activeElement as HTMLElement | null;
const rowText = () => active()?.querySelector(".menu-row-label")?.textContent;

function items(run = vi.fn()): MenuItem[] {
  return [
    { label: "Open", icon: "open_in_new", shortcut: ["mod", "O"], run },
    { label: "Duplicate", description: "Copies the part with a new number.", run },
    {
      label: "Export",
      items: [
        { label: "PDF", run },
        { label: "STEP", run },
      ],
    },
    { kind: "separator" },
    {
      kind: "group",
      label: "View",
      items: [
        { kind: "checkbox", label: "Show grid", checked: true },
        { kind: "radio", label: "Compact", checked: false },
      ],
    },
    { label: "Archive", disabled: true, disabledReason: "Released parts can't be archived." },
    { label: "Delete", danger: true, run },
  ];
}

function popup(list: MenuItem[], extra = "") {
  const open = ref(false);
  const onSelect = vi.fn();
  const onToggle = vi.fn();
  const wrapper = renderTemplate(
    `<div>
      <Menu v-model:open="open" label="Part actions" :items="list" ${extra}
        @select="onSelect" @toggle="onToggle">
        <template #trigger="{ props }"><button v-bind="props">Actions</button></template>
      </Menu>
      <button id="after">After</button>
    </div>`,
    { Menu },
    () => ({ open, list, onSelect, onToggle }),
  );
  return { wrapper, open, onSelect, onToggle, trigger: wrapper.get("button").element };
}

describe("Menu (07.05)", () => {
  it("↓ on the trigger opens on the first row; the arrows wrap; letters jump", async () => {
    const { trigger, open } = popup(items());
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    key(trigger, "ArrowDown");
    await tick();
    expect(open.value).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const menu = document.querySelector('[role="menu"]');
    expect(trigger.getAttribute("aria-controls")).toBe(menu?.id);
    expect(rowText()).toBe("Open");
    key(active(), "ArrowUp");
    expect(rowText()).toBe("Delete");
    key(active(), "ArrowDown");
    expect(rowText()).toBe("Open");
    key(active(), "e");
    expect(rowText()).toBe("Export");
    key(active(), "End");
    expect(rowText()).toBe("Delete");
    expect(await axe(document.querySelector(".menu-panel") as HTMLElement)).toHaveNoViolations();
  });

  it("↑ on the trigger opens on the last row", async () => {
    const { trigger } = popup(items());
    key(trigger, "ArrowUp");
    await tick();
    expect(rowText()).toBe("Delete");
  });

  it("Enter runs an action, closes and returns focus to the trigger", async () => {
    const run = vi.fn();
    const { trigger, open, onSelect } = popup(items(run));
    key(trigger, "Enter");
    await tick();
    key(active(), "Enter");
    await tick();
    expect(run).toHaveBeenCalledOnce();
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ label: "Open" }));
    expect(open.value).toBe(false);
    expect(active()).toBe(trigger);
  });

  it("Space toggles a check without closing; disabled rows stay focusable but inert", async () => {
    const { trigger, open, onToggle, onSelect } = popup(items());
    key(trigger, "Enter");
    await tick();
    const check = document.querySelector<HTMLElement>('[role="menuitemcheckbox"]');
    expect(check?.getAttribute("aria-checked")).toBe("true");
    check?.focus();
    key(check, " ");
    expect(onToggle).toHaveBeenCalledWith(expect.objectContaining({ label: "Show grid" }), false);
    expect(open.value).toBe(true);
    const radio = document.querySelector<HTMLElement>('[role="menuitemradio"]');
    radio?.click();
    expect(onToggle).toHaveBeenLastCalledWith(expect.objectContaining({ label: "Compact" }), true);
    const archive = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((row) =>
      row.textContent?.includes("Archive"),
    );
    expect(archive?.getAttribute("aria-disabled")).toBe("true");
    archive?.click();
    expect(onSelect).not.toHaveBeenCalled();
    // The group is labelled.
    expect(document.querySelector('[role="group"]')?.getAttribute("aria-label")).toBe("View");
  });

  it("→ opens a submenu on its first row, ← closes it back to its row", async () => {
    const run = vi.fn();
    const { trigger, open } = popup(items(run));
    key(trigger, "Enter");
    await tick();
    key(active(), "e");
    const exportRow = active();
    expect(exportRow?.getAttribute("aria-haspopup")).toBe("menu");
    key(exportRow, "ArrowRight");
    await tick();
    expect(exportRow?.getAttribute("aria-expanded")).toBe("true");
    expect(rowText()).toBe("PDF");
    key(active(), "ArrowLeft");
    await tick();
    expect(active()).toBe(exportRow);
    expect(document.querySelectorAll('[role="menu"]').length).toBe(1);
    // Escape in a submenu closes only that tier.
    key(exportRow, "Enter");
    await tick();
    key(active(), "Escape");
    await tick();
    expect(active()).toBe(exportRow);
    expect(open.value).toBe(true);
    // Choosing in a submenu closes every tier.
    key(exportRow, "ArrowRight");
    await tick();
    key(active(), "ArrowDown");
    key(active(), "Enter");
    await tick();
    expect(run).toHaveBeenCalledWith(expect.objectContaining({ label: "STEP" }));
    expect(open.value).toBe(false);
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });

  it("opens a submenu after hovering its row (hover intent)", async () => {
    vi.useFakeTimers();
    const { trigger } = popup(items());
    pointerClick(trigger);
    await tick();
    const exportRow = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((row) =>
      row.textContent?.includes("Export"),
    );
    exportRow?.dispatchEvent(Object.assign(new Event("pointerenter"), { pointerType: "mouse" }));
    vi.advanceTimersByTime(150);
    await tick();
    expect(document.querySelectorAll('[role="menu"]').length).toBe(1);
    vi.advanceTimersByTime(100);
    await tick();
    expect(document.querySelectorAll('[role="menu"]').length).toBe(2);
  });

  it("Escape closes and returns focus; Tab closes and moves on", async () => {
    const { trigger, open } = popup(items());
    key(trigger, "Enter");
    await tick();
    key(active(), "Escape");
    await tick();
    expect(open.value).toBe(false);
    expect(active()).toBe(trigger);
    key(trigger, "Enter");
    await tick();
    key(active(), "Tab");
    await tick();
    expect(open.value).toBe(false);
    expect(active()?.id).toBe("after");
  });

  it("a pointer click opens it with focus on the menu", async () => {
    const { trigger } = popup(items());
    pointerClick(trigger);
    await tick();
    expect(active()?.getAttribute("role")).toBe("menu");
  });

  it("over ten rows it has a filter; ↓ goes to the first match", async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ label: `Part ${i + 1}` }));
    const { trigger } = popup([...many, { label: "Rename" }]);
    pointerClick(trigger);
    await tick();
    const filter = document.querySelector<HTMLInputElement>(".menu-filter");
    expect(active()).toBe(filter);
    if (filter) {
      filter.value = "ren";
      filter.dispatchEvent(new Event("input"));
    }
    await tick();
    expect(document.querySelectorAll('[role="menuitem"]').length).toBe(1);
    key(filter, "ArrowDown");
    expect(rowText()).toBe("Rename");
  });

  it("inline: one tab stop that follows focus", async () => {
    renderTemplate(`<Menu inline label="View" :items="list" />`, { Menu }, () => ({
      list: items(),
    }));
    await tick();
    const rows = [...document.querySelectorAll<HTMLElement>("[data-menu-entry]")];
    expect(rows.filter((row) => row.tabIndex === 0)).toHaveLength(1);
    rows[0]?.focus();
    key(rows[0] ?? null, "ArrowDown");
    expect(active()).toBe(rows[1]);
    expect(rows[1]?.tabIndex).toBe(0);
    expect(rows[0]?.tabIndex).toBe(-1);
    expect(await axe(document.querySelector(".menu-panel") as HTMLElement)).toHaveNoViolations();
  });

  it("expandable groups: one open at a time", async () => {
    const list: MenuItem[] = [
      { kind: "group", label: "Inlet", expandable: true, open: true, items: [{ label: "Plenum" }] },
      { kind: "group", label: "Exhaust", expandable: true, items: [{ label: "Manifold" }] },
    ];
    renderTemplate(`<Menu inline label="Systems" :items="list" />`, { Menu }, () => ({ list }));
    await tick();
    const [inlet, exhaust] = [...document.querySelectorAll<HTMLElement>("[data-group]")];
    expect(inlet?.getAttribute("aria-expanded")).toBe("true");
    expect(exhaust?.getAttribute("aria-expanded")).toBe("false");
    exhaust?.click();
    await tick();
    expect(inlet?.getAttribute("aria-expanded")).toBe("false");
    expect(exhaust?.getAttribute("aria-expanded")).toBe("true");
    expect(
      document.getElementById(inlet?.getAttribute("aria-controls") ?? "")?.closest("[hidden]"),
    ).not.toBeNull();
  });

  it("on phones it is a sheet and submenus drill in with a back row", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const run = vi.fn();
    const { trigger } = popup(items(run));
    pointerClick(trigger);
    await tick();
    const sheet = document.querySelector('[role="dialog"]');
    expect(sheet?.textContent).toContain("Part actions");
    const exportRow = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((row) =>
      row.textContent?.includes("Export"),
    );
    exportRow?.click();
    await tick();
    expect(document.querySelector(".menu-back")?.textContent).toContain(
      tk("common.menu.back", { label: "Part actions" }),
    );
    expect(document.querySelector(".menu-path")?.textContent).toContain("Part actions › Export");
    expect(document.querySelectorAll('[role="menuitem"]')).toHaveLength(2);
    document.querySelector<HTMLElement>(".menu-back")?.click();
    await tick();
    expect(document.querySelector(".menu-back")).toBeNull();
  });
});

describe("filterItems", () => {
  it("keeps matching rows, opens groups and lifts submenu matches", () => {
    const result = filterItems(items(), "pdf");
    expect(result.map((item) => item.label)).toEqual(["PDF"]);
    const grouped = filterItems(items(), "grid");
    expect(grouped[0]).toMatchObject({ kind: "group", open: true });
    expect(filterItems(items(), "  ")).toHaveLength(7);
  });
});
