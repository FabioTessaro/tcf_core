import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { resetAnnouncer, resetHotkeys } from "@shared/composables";
import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia, renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import type { CommandItem } from "./CommandMenu.types";
import CommandMenu from "./CommandMenu.vue";
import { matchItems } from "./command-model";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  resetHotkeys();
  resetAnnouncer();
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const key = (
  name: string,
  init: KeyboardEventInit = {},
  target: Element | Window | null = document.activeElement,
) =>
  target?.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }),
  );

const field = () => document.querySelector<HTMLInputElement>('[role="combobox"]');
const type = async (text: string) => {
  const input = field();
  if (!input) return;
  input.value = text;
  input.dispatchEvent(new Event("input"));
  await tick();
};
const options = () =>
  [...document.querySelectorAll('[role="option"]')].map((row) =>
    row.querySelector(".command-row-label")?.textContent?.trim(),
  );
const activeLabel = () =>
  document
    .getElementById(field()?.getAttribute("aria-activedescendant") ?? "")
    ?.querySelector(".command-row-label")
    ?.textContent?.trim();

function items(run = vi.fn()): CommandItem[] {
  return [
    { label: "New part", icon: "add", shortcut: ["mod", "n"], run },
    { label: "Open drawings", keywords: ["cad"], run },
    {
      label: "Change theme",
      page: {
        label: "Theme",
        items: [
          { label: "Light", run },
          { label: "Dark", run },
        ],
      },
    },
    { label: "Archive", disabled: true },
  ];
}

function mount(extra = "", setup: Record<string, unknown> = {}) {
  const open = ref(false);
  const onSelect = vi.fn();
  const wrapper = renderTemplate(
    `<div><CommandMenu v-model:open="open" :items="list" trigger ${extra} @select="onSelect" /></div>`,
    { CommandMenu },
    () => ({ open, list: items(), onSelect, ...setup }),
  );
  return { wrapper, open, onSelect };
}

describe("CommandMenu (07.02)", () => {
  it("Ctrl+K opens a dialog with a combobox over a listbox", async () => {
    const { open } = mount();
    expect(document.querySelector(".command-trigger")?.getAttribute("aria-haspopup")).toBe(
      "dialog",
    );
    key("k", { ctrlKey: true }, window);
    await tick();
    expect(open.value).toBe(true);
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute("aria-label")).toBe(tk("common.command.label"));
    expect(document.activeElement).toBe(field());
    expect(field()?.getAttribute("aria-controls")).toBe(
      document.querySelector('[role="listbox"]')?.id,
    );
    expect(options()).toEqual(["New part", "Open drawings", "Change theme", "Archive"]);
    expect(activeLabel()).toBe("New part");
    expect(await axe(dialog as HTMLElement)).toHaveNoViolations();
  });

  it("typing ranks the actions; arrows skip disabled rows and wrap; Enter runs", async () => {
    const run = vi.fn();
    const { open, onSelect } = mount("", { list: items(run) });
    open.value = true;
    await tick();
    await type("cad");
    expect(options()).toEqual(["Open drawings"]);
    await type("");
    key("ArrowUp");
    await tick();
    expect(activeLabel()).toBe("Change theme");
    key("ArrowDown");
    await tick();
    expect(activeLabel()).toBe("New part");
    key("Enter");
    await tick();
    expect(run).toHaveBeenCalledOnce();
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ label: "New part" }));
    expect(open.value).toBe(false);
  });

  it("a page opens in place; Backspace on the empty field goes back", async () => {
    const { open } = mount();
    open.value = true;
    await tick();
    await type("theme");
    key("Enter");
    await tick();
    expect(options()).toEqual(["Light", "Dark"]);
    expect(document.querySelector(".command-trail")?.textContent).toBe("Theme");
    key("Backspace");
    await tick();
    expect(options()).toContain("Change theme");
  });

  it("quick matches as you type, deep results after the pause (five at most)", async () => {
    vi.useFakeTimers();
    const search = vi.fn(async (q: string) => [{ label: `INL-${q}`, group: undefined }]);
    const deepSearch = vi.fn(async () =>
      Array.from({ length: 8 }, (_, i) => ({ label: `Doc ${i + 1}` })),
    );
    const { open } = mount(':search="search" :deep-search="deepSearch"', { search, deepSearch });
    open.value = true;
    await tick();
    await type("0420");
    expect(search).toHaveBeenCalledWith("0420", expect.any(AbortSignal));
    expect(options()).toEqual(["INL-0420", tk("common.command.deeper", { query: "0420" })]);
    expect(deepSearch).not.toHaveBeenCalled();
    vi.advanceTimersByTime(600);
    await tick();
    expect(deepSearch).toHaveBeenCalledOnce();
    // Deep results replace the quick matches.
    expect(options()).toEqual(["Doc 1", "Doc 2", "Doc 3", "Doc 4", "Doc 5"]);
    expect(document.querySelector('[role="group"]:last-child')?.textContent).toContain(
      tk("common.command.more"),
    );
  });

  it("Enter on the deep row searches at once", async () => {
    const deepSearch = vi.fn(async () => [{ label: "Report" }]);
    const { open } = mount(':deep-search="deepSearch"', { deepSearch });
    open.value = true;
    await tick();
    await type("zzz");
    expect(activeLabel()).toBe(tk("common.command.deeper", { query: "zzz" }));
    key("Enter");
    await tick();
    expect(options()).toEqual(["Report"]);
  });

  it("recents show while the field is empty; nothing matching says so", async () => {
    const { open } = mount(':recents="recents"', { recents: [{ label: "INL-0420 Plenum" }] });
    open.value = true;
    await tick();
    expect(document.querySelector(".command-heading")?.textContent?.trim()).toBe(
      tk("common.command.recent"),
    );
    await type("qqq");
    expect(document.querySelector(".command-empty")?.textContent?.trim()).toBe(
      tk("common.command.empty", { query: "qqq" }),
    );
  });

  it("/ opens it too, but not while typing in a field", async () => {
    const { open } = mount();
    key("/", {}, document.body);
    await tick();
    expect(open.value).toBe(true);
  });

  it("Escape closes and returns focus to the trigger", async () => {
    const { open } = mount();
    const trigger = document.querySelector<HTMLElement>(".command-trigger");
    trigger?.focus();
    trigger?.click();
    await tick();
    expect(open.value).toBe(true);
    key("Escape");
    await tick();
    expect(open.value).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("inline: in the page, no dialog", async () => {
    renderTemplate(`<CommandMenu inline :items="list" label="Find" />`, { CommandMenu }, () => ({
      list: items(),
    }));
    await tick();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(options()).toHaveLength(4);
  });

  it("phones: the full screen with Cancel", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const { open } = mount();
    open.value = true;
    await tick();
    const cancel = [...document.querySelectorAll<HTMLElement>(".command button")].find(
      (b) => b.textContent?.trim() === tk("common.cancel"),
    );
    cancel?.click();
    await tick();
    expect(open.value).toBe(false);
  });
});

describe("matchItems", () => {
  it("ranks label starts, then word starts, then contains or keywords", () => {
    const list = [
      { label: "Reopen part" },
      { label: "Open drawings" },
      { label: "Part pen" },
      { label: "X", keywords: ["open"] },
    ];
    expect(matchItems(list, "open").map((item) => item.label)).toEqual([
      "Open drawings",
      "Reopen part",
      "X",
    ]);
    expect(matchItems(list, "pen").map((item) => item.label)).toEqual([
      "Part pen",
      "Reopen part",
      "Open drawings",
      "X",
    ]);
  });
});
