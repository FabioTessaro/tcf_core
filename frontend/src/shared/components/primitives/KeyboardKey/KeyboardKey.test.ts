import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import { keyLabel } from "./key-labels";
import KeyboardKey from "./KeyboardKey.vue";

afterEach(() => vi.unstubAllGlobals());

const t = (key: string) => key;

describe("KeyboardKey (03.10)", () => {
  it("is one <kbd> per key inside a <kbd>, read as full names", async () => {
    vi.stubGlobal("navigator", { platform: "Win32" });
    const wrapper = render(KeyboardKey, { props: { keys: ["mod", "shift", "k"] } });
    const outer = wrapper.get("kbd.key-combo");
    const keys = outer.findAll("kbd.key");
    expect(keys.map((k) => k.find("[aria-hidden]").text())).toEqual(["Ctrl", "Shift", "K"]);
    expect(keys.map((k) => k.get(".key-name").text())).toEqual(["Control", "Shift", "K"]);
    expect(outer.findAll(".key-combo-joiner")).toHaveLength(2);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("follows macOS: ⌘ ⌥ ⇧", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    const wrapper = render(KeyboardKey, { props: { keys: ["mod", "alt", "shift", "s"] } });
    expect(wrapper.findAll("kbd.key").map((k) => k.find("[aria-hidden]").text())).toEqual([
      "⌘",
      "⌥",
      "⇧",
      "S",
    ]);
    expect(wrapper.findAll(".key-name").map((k) => k.text())).toEqual([
      "Command",
      "Option",
      "Shift",
      "S",
    ]);
  });

  it("shows a single key alone, in its size", () => {
    const wrapper = render(KeyboardKey, { props: { keys: "escape", size: "s" } });
    expect(wrapper.find(".key-combo").exists()).toBe(false);
    expect(wrapper.get("kbd").attributes("data-size")).toBe("s");
    expect(wrapper.get(".key-name").text()).toBe("Escape");
  });
});

describe("keyLabel", () => {
  it("names keys per platform and keeps characters", () => {
    expect(keyLabel("mod", "other", t)).toEqual({
      short: "common.keys.short.control",
      name: "common.keys.name.control",
    });
    expect(keyLabel("mod", "mac", t)).toEqual({
      short: "common.keys.short.command",
      name: "common.keys.name.command",
    });
    expect(keyLabel("up", "other", t)).toEqual({
      short: "common.keys.short.up",
      name: "common.keys.name.up",
    });
    expect(keyLabel("/", "mac", t)).toEqual({ short: "/", name: "/" });
    expect(keyLabel("F5", "other", t)).toEqual({ short: "F5", name: "F5" });
  });
});
