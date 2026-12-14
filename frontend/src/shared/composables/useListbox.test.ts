import { afterEach, describe, expect, it, vi } from "vitest";

import { useListbox } from "./useListbox";

const labels = ["Billet", "Bar", "Casting", "Disabled", "Forging", "Sheet"];

function list(disabled = new Set([3])) {
  return useListbox({
    count: () => labels.length,
    disabled: (index) => disabled.has(index),
    label: (index) => labels.at(index) ?? "",
    page: 3,
  });
}

const key = (name: string) => new KeyboardEvent("keydown", { key: name, cancelable: true });

afterEach(() => vi.useRealTimers());

describe("useListbox (05.19, 05.22)", () => {
  it("arrows move from nothing to the ends, skipping disabled options", () => {
    const box = list();
    box.move(1);
    expect(box.active.value).toBe(0);
    box.set(-1);
    box.move(-1);
    expect(box.active.value).toBe(5);
    box.set(2);
    box.move(1);
    expect(box.active.value).toBe(4);
    box.move(-1);
    expect(box.active.value).toBe(2);
  });

  it("Home, End and pages, clamped", () => {
    const box = list();
    expect(box.onKey(key("End"))).toBe(true);
    expect(box.active.value).toBe(5);
    box.onKey(key("Home"));
    expect(box.active.value).toBe(0);
    box.onKey(key("PageDown"));
    expect(box.active.value).toBe(4);
    box.onKey(key("PageDown"));
    expect(box.active.value).toBe(5);
    box.onKey(key("PageUp"));
    expect(box.active.value).toBe(2);
    box.onKey(key("ArrowDown"));
    box.onKey(key("ArrowUp"));
    expect(box.active.value).toBe(2);
    const other = key("a");
    expect(box.onKey(other)).toBe(false);
    expect(other.defaultPrevented).toBe(false);
  });

  it("a disabled end falls back to the nearest enabled option", () => {
    const box = list(new Set([5]));
    box.set(4);
    box.move(1);
    expect(box.active.value).toBe(4);
  });

  it("nothing to move in an empty list", () => {
    const box = useListbox({ count: () => 0, label: () => "" });
    box.move(1);
    expect(box.active.value).toBe(-1);
    box.first();
    expect(box.active.value).toBe(-1);
  });

  it("typing jumps; a repeated letter cycles; typed fast it adds up", () => {
    vi.useFakeTimers();
    const box = list();
    expect(box.typeahead("b")).toBe(true);
    expect(box.active.value).toBe(0);
    vi.advanceTimersByTime(600);
    box.typeahead("b");
    expect(box.active.value).toBe(1);
    vi.advanceTimersByTime(600);
    box.typeahead("s");
    box.typeahead("h");
    expect(box.active.value).toBe(5);
    vi.advanceTimersByTime(600);
    box.typeahead("d");
    expect(box.active.value).toBe(5);
    expect(box.typeahead(" ")).toBe(false);
    expect(box.typeahead("Enter")).toBe(false);
  });
});
