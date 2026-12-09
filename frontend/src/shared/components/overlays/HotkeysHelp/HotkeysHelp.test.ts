import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { registerHotkey, resetHotkeys } from "@shared/composables";
import { typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import HotkeysHelp from "./HotkeysHelp.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetHotkeys();
  document.body.innerHTML = "";
});

const press = (key: string, init: KeyboardEventInit = {}) =>
  document.body.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }),
  );

describe("HotkeysHelp (03.08)", () => {
  it("? opens the list of shortcuts, read as words", async () => {
    registerHotkey({
      id: "save",
      keys: ["mod", "s"],
      label: "Save",
      group: "Editor",
      run: () => undefined,
    });
    registerHotkey({
      id: "go-parts",
      keys: [["g"], ["p"]],
      label: "Go to parts",
      group: "Editor",
      run: () => undefined,
    });
    const wrapper = render(HotkeysHelp, { props: {} });
    await nextTick();
    press("?", { shiftKey: true });
    await nextTick();
    await nextTick();
    expect(document.querySelector(".dialog")?.textContent).toContain(tk("common.hotkeys.title"));
    const rows = [...document.querySelectorAll(".hotkeys-help-row")].map((row) =>
      row.getAttribute("aria-label"),
    );
    expect(rows).toContain(tk("common.hotkeys.row", { label: "Go to parts", keys: "G then P" }));
    expect(rows.some((row) => row?.startsWith("Save, "))).toBe(true);
    expect(rows).toContain(
      tk("common.hotkeys.row", { label: tk("common.hotkeys.open"), keys: "?" }),
    );
    expect(await axe(document.body)).toHaveNoViolations();
    wrapper.unmount();
  });

  it("the filter matches actions and keys; no match says so", async () => {
    registerHotkey({
      id: "save",
      keys: ["mod", "s"],
      label: "Save",
      group: "Editor",
      run: () => undefined,
    });
    render(HotkeysHelp, { props: { open: true } });
    await nextTick();
    await nextTick();
    const filter = document.querySelector<HTMLInputElement>(".hotkeys-help-filter input");
    if (!filter) throw new Error("no filter");
    await typeInto(filter, "save");
    expect(document.querySelectorAll(".hotkeys-help-row")).toHaveLength(1);
    await typeInto(filter, "zzz");
    expect(document.querySelector(".hotkeys-help-empty")?.textContent).toContain(
      tk("common.hotkeys.noMatches", { query: "zzz" }),
    );
  });
});
