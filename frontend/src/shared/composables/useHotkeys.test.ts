import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import {
  hotkeySequence,
  hotkeySettings,
  registerHotkey,
  resetHotkeys,
  useHotkeyList,
  useHotkeys,
} from "./useHotkeys";

const press = (key: string, init: KeyboardEventInit = {}, target: EventTarget = document.body) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

afterEach(() => {
  resetHotkeys();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("useHotkeys (03.08)", () => {
  it("runs a combination with the platform's command key", () => {
    const run = vi.fn();
    registerHotkey({ id: "save", keys: ["mod", "s"], label: "Save", group: "Editing", run });
    press("s");
    expect(run).not.toHaveBeenCalled();
    const event = press("s", { ctrlKey: true });
    expect(run).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    press("S", { ctrlKey: true, shiftKey: true });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("symbols carry their own shift; named keys and alt match", () => {
    const help = vi.fn();
    const back = vi.fn();
    registerHotkey({ id: "help", keys: ["?"], label: "Help", group: "Global", run: help });
    registerHotkey({
      id: "back",
      keys: ["alt", "left"],
      label: "Back",
      group: "Global",
      run: back,
    });
    press("?", { shiftKey: true });
    press("ArrowLeft", { altKey: true });
    press("Shift");
    expect(help).toHaveBeenCalledTimes(1);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("sequences within a second", () => {
    vi.useFakeTimers();
    const run = vi.fn();
    registerHotkey({ id: "goto", keys: [["g"], ["p"]], label: "Go to parts", group: "Go", run });
    press("g");
    press("p");
    expect(run).toHaveBeenCalledTimes(1);
    press("g");
    vi.advanceTimersByTime(1500);
    press("p");
    expect(run).toHaveBeenCalledTimes(1);
    expect(hotkeySequence([["g"], ["p"]])).toHaveLength(2);
    expect(hotkeySequence(["mod", "k"])).toEqual([["mod", "k"]]);
  });

  it("single keys wait while typing and can be turned off; mod keys still work", () => {
    const single = vi.fn();
    const combo = vi.fn();
    registerHotkey({ id: "new", keys: ["n"], label: "New", group: "Global", run: single });
    registerHotkey({ id: "find", keys: ["mod", "k"], label: "Find", group: "Global", run: combo });
    const input = document.createElement("input");
    document.body.append(input);
    press("n", {}, input);
    press("k", { ctrlKey: true }, input);
    expect(single).not.toHaveBeenCalled();
    expect(combo).toHaveBeenCalledTimes(1);
    hotkeySettings.singleKey = false;
    press("n");
    expect(single).not.toHaveBeenCalled();
    hotkeySettings.singleKey = true;
    press("n");
    expect(single).toHaveBeenCalledTimes(1);
  });

  it("lists by group, the page's first; removing and replacing", async () => {
    const remove = registerHotkey({ id: "a", keys: ["a"], label: "A", group: "Global" });
    registerHotkey({ id: "b", keys: ["b"], label: "B", group: "Parts", context: true });
    const Probe = defineComponent({
      setup() {
        useHotkeys([{ id: "c", keys: ["c"], label: "C", group: "Parts" }]);
        const list = useHotkeyList();
        return () =>
          h("p", list.value.map((group) => `${group.name}:${group.hotkeys.length}`).join(","));
      },
    });
    const wrapper = mount(Probe);
    await nextTick();
    expect(wrapper.text()).toBe("Parts:2,Global:1");
    remove();
    remove();
    wrapper.unmount();
    const again = mount(Probe);
    await nextTick();
    expect(again.text()).toBe("Parts:2");
    again.unmount();
  });

  it("a prevented or composing key is left alone", () => {
    const run = vi.fn();
    registerHotkey({ id: "x", keys: ["x"], label: "X", group: "G", run });
    document.body.addEventListener("keydown", (event) => event.preventDefault(), { once: true });
    press("x");
    press("x", { isComposing: true });
    expect(run).not.toHaveBeenCalled();
  });
});
