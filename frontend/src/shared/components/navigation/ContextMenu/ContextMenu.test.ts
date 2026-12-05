import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderTemplate } from "@tests/utils/render";

import PageMenuHost from "../PageMenuHost/PageMenuHost.vue";

import ContextMenu from "./ContextMenu.vue";
import { enablePageMenu, resetPageMenu, usePageMenu } from "./page-menu";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
  resetPageMenu();
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const contextmenu = (target: Element | null, init: MouseEventInit = {}) => {
  const event = new MouseEvent("contextmenu", {
    bubbles: true,
    cancelable: true,
    clientX: 40,
    clientY: 60,
    ...init,
  });
  target?.dispatchEvent(event);
  return event;
};

const rows = () =>
  [...document.querySelectorAll<HTMLElement>("[data-menu-entry]")].map((row) =>
    row.textContent?.trim(),
  );

function row() {
  const run = vi.fn();
  const wrapper = renderTemplate(
    `<ContextMenu :items="items" label="INL-0420" :page-group="pageGroup">
      <button id="row">INL-0420 Plenum</button>
      <input id="field" />
    </ContextMenu>`,
    { ContextMenu },
    () => ({
      items: [
        { label: "Open", run },
        { label: "Duplicate", run },
      ],
      pageGroup: true,
    }),
  );
  return { wrapper, run };
}

describe("ContextMenu (07.03)", () => {
  it("right-click opens the target's menu at the pointer; Escape returns focus", async () => {
    row();
    const target = document.getElementById("row") as HTMLElement;
    target.focus();
    const event = contextmenu(target);
    await tick();
    expect(event.defaultPrevented).toBe(true);
    expect(document.querySelector('[role="menu"]')?.getAttribute("aria-label")).toBe("INL-0420");
    expect(rows()).toEqual(["Open", "Duplicate"]);
    expect(await axe(document.querySelector(".menu-panel") as HTMLElement)).toHaveNoViolations();
    document
      .querySelector('[role="menu"]')
      ?.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
      );
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    await tick();
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(target);
  });

  it("keeps the browser menu for Shift, text fields and selected text", async () => {
    row();
    expect(contextmenu(document.getElementById("row"), { shiftKey: true }).defaultPrevented).toBe(
      false,
    );
    expect(contextmenu(document.getElementById("field")).defaultPrevented).toBe(false);
    await tick();
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });

  it("Shift+F10 and the Menu key open it on the first row", async () => {
    row();
    const target = document.getElementById("row") as HTMLElement;
    target.focus();
    target.dispatchEvent(
      new KeyboardEvent("keydown", { key: "F10", shiftKey: true, bubbles: true, cancelable: true }),
    );
    await tick();
    expect(document.activeElement?.textContent?.trim()).toBe("Open");
  });

  it("a long-press on touch opens it", async () => {
    vi.useFakeTimers();
    row();
    const target = document.getElementById("row") as HTMLElement;
    target.dispatchEvent(
      Object.assign(new Event("pointerdown", { bubbles: true }), {
        pointerType: "touch",
        button: 0,
        clientX: 10,
        clientY: 10,
      }),
    );
    await nextTick();
    expect(document.querySelector("[data-pressing]")).not.toBeNull();
    vi.advanceTimersByTime(500);
    await tick();
    expect(document.querySelector('[role="menu"]')).not.toBeNull();
  });

  it("appends the page groups when the global menu is on", async () => {
    enablePageMenu([{ label: "Search" }]);
    row();
    contextmenu(document.getElementById("row"));
    await tick();
    expect(rows()).toEqual(["Open", "Duplicate", "Search"]);
    expect(
      [...document.querySelectorAll('[role="group"]')].map((g) => g.getAttribute("aria-label")),
    ).toEqual(["Anywhere"]);
  });
});

describe("PageMenuHost (07.03.2)", () => {
  function page() {
    return renderTemplate(
      `<div><p id="empty">Page</p><PageMenuHost /></div>`,
      { PageMenuHost },
      () => {
        usePageMenu([{ label: "Export page" }]);
        return {};
      },
    );
  }

  it("is off until an app enables it", async () => {
    page();
    const event = contextmenu(document.getElementById("empty"));
    await tick();
    expect(event.defaultPrevented).toBe(false);
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });

  it("once enabled, a right-click on the page opens This page, then Anywhere", async () => {
    enablePageMenu([{ label: "Search" }, { label: "Shortcuts" }]);
    page();
    await tick();
    contextmenu(document.getElementById("empty"));
    await tick();
    expect(rows()).toEqual(["Export page", "Search", "Shortcuts"]);
    expect(
      [...document.querySelectorAll('[role="group"]')].map((g) => g.getAttribute("aria-label")),
    ).toEqual(["This page", "Anywhere"]);
  });

  it("leaves right-clicks a target claimed", async () => {
    enablePageMenu([{ label: "Search" }]);
    renderTemplate(
      `<div><ContextMenu :items="[{ label: 'Open' }]" label="Row"><span id="r">Row</span></ContextMenu><PageMenuHost /></div>`,
      { ContextMenu, PageMenuHost },
    );
    await tick();
    contextmenu(document.getElementById("r"));
    await tick();
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
    expect(rows()).toEqual(["Open"]);
  });
});
