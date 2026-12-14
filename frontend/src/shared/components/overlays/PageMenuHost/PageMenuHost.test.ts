import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import { renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import { enablePageMenu, resetPageMenu, usePageMenu } from "../ContextMenu/page-menu";
import ContextMenu from "../ContextMenu/ContextMenu.vue";

import PageMenuHost from "./PageMenuHost.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetPageMenu();
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const contextmenu = (target: Element | null) => {
  const event = new MouseEvent("contextmenu", {
    bubbles: true,
    cancelable: true,
    clientX: 40,
    clientY: 60,
  });
  target?.dispatchEvent(event);
  return event;
};

const rows = () =>
  [...document.querySelectorAll<HTMLElement>("[data-menu-entry]")].map((row) =>
    row.textContent?.trim(),
  );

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
    ).toEqual([tk("common.contextMenu.thisPage"), tk("common.contextMenu.anywhere")]);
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

  it("Shift+F10 opens it at the focused element (07.03.2)", async () => {
    enablePageMenu([{ label: "Search" }]);
    renderTemplate(`<div><button id="b">Part</button><PageMenuHost /></div>`, { PageMenuHost });
    await tick();
    const button = document.getElementById("b") as HTMLElement;
    button.focus();
    button.dispatchEvent(
      new KeyboardEvent("keydown", { key: "F10", shiftKey: true, bubbles: true, cancelable: true }),
    );
    await tick();
    expect(rows()).toEqual(["Search"]);
  });

  it("takes its texts as overrides (FE-I18N-005)", async () => {
    enablePageMenu([{ label: "Search" }]);
    renderTemplate(
      `<div><p id="empty">Page</p><PageMenuHost :texts="{ 'contextMenu.anywhere': 'Everywhere' }" /></div>`,
      { PageMenuHost },
    );
    await tick();
    contextmenu(document.getElementById("empty"));
    await tick();
    expect(document.querySelector('[role="group"]')?.getAttribute("aria-label")).toBe("Everywhere");
    expect(document.querySelector('[role="menu"]')?.getAttribute("aria-label")).toBe(
      tk("common.contextMenu.label"),
    );
  });
});
