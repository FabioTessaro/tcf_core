import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, ref } from "vue";

import { useDismiss } from "./useDismiss";

function element(html = "<button>Inside</button>"): HTMLElement {
  const node = document.createElement("div");
  node.innerHTML = html;
  document.body.append(node);
  return node;
}

const press = (target: Element) =>
  target.dispatchEvent(new Event("pointerdown", { bubbles: true }) as PointerEvent);
const escape = () =>
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useDismiss (08.03, 08.06)", () => {
  it("closes on a press outside, not inside or on the trigger", () => {
    const trigger = element("<button>Open</button>");
    const panel = element();
    const outside = element("<p>Page</p>");
    const onDismiss = vi.fn();
    const scope = effectScope();
    const dismiss = scope.run(() => useDismiss(ref(panel), onDismiss, { trigger: ref(trigger) }));
    dismiss?.activate();
    press(panel.querySelector("button") as Element);
    press(trigger);
    expect(onDismiss).not.toHaveBeenCalled();
    press(outside);
    expect(onDismiss).toHaveBeenCalledWith("outside");
    scope.stop();
  });

  it("Escape closes the innermost layer holding focus, only that one", () => {
    const outer = element('<button id="a">A</button>');
    const inner = element('<button id="b">B</button>');
    const closeOuter = vi.fn();
    const closeInner = vi.fn();
    const scope = effectScope();
    scope.run(() => {
      useDismiss(ref(outer), closeOuter).activate();
      useDismiss(ref(inner), closeInner).activate();
    });
    inner.querySelector<HTMLElement>("#b")?.focus();
    escape();
    expect(closeInner).toHaveBeenCalledWith("escape");
    expect(closeOuter).not.toHaveBeenCalled();
    // Focus elsewhere: nobody holds it, nothing closes.
    document.body.focus();
    (document.activeElement as HTMLElement | null)?.blur();
    escape();
    expect(closeOuter).not.toHaveBeenCalled();
    scope.stop();
  });

  it("can keep outside presses and stops listening when deactivated", () => {
    const panel = element();
    const outside = element("<p>Page</p>");
    const onDismiss = vi.fn();
    const scope = effectScope();
    const dismiss = scope.run(() => useDismiss(ref(panel), onDismiss, { outside: false }));
    dismiss?.activate();
    press(outside);
    expect(onDismiss).not.toHaveBeenCalled();
    dismiss?.deactivate();
    panel.querySelector("button")?.focus();
    escape();
    expect(onDismiss).not.toHaveBeenCalled();
    scope.stop();
  });
});
