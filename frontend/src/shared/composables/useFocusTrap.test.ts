import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, ref } from "vue";

import { useFocusTrap } from "./useFocusTrap";

function layer(html: string): HTMLElement {
  const element = document.createElement("div");
  element.innerHTML = html;
  document.body.append(element);
  return element;
}

function tab(shift = false): void {
  const event = new KeyboardEvent("keydown", { key: "Tab", shiftKey: shift, cancelable: true });
  document.dispatchEvent(event);
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useFocusTrap (03.07)", () => {
  it("focuses the first field, cycles Tab, makes the page inert and returns focus", () => {
    const page = layer('<button id="trigger">Open</button>');
    const trigger = page.querySelector<HTMLElement>("#trigger");
    trigger?.focus();
    const dialog = layer(
      '<button data-dismiss>×</button><input id="name" /><button id="save">Save</button>',
    );
    const scope = effectScope();
    const trap = scope.run(() => useFocusTrap(ref(dialog)));
    trap?.activate();
    expect(document.activeElement?.id).toBe("name");
    expect(page.hasAttribute("inert")).toBe(true);
    expect(dialog.hasAttribute("inert")).toBe(false);

    dialog.querySelector<HTMLElement>("#save")?.focus();
    tab();
    expect(document.activeElement?.hasAttribute("data-dismiss")).toBe(true);
    tab(true);
    expect(document.activeElement?.id).toBe("save");

    trap?.deactivate();
    expect(page.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(trigger);
    scope.stop();
  });

  it("starts on the safe button, not the ×, when there is no field", () => {
    const dialog = layer('<button data-dismiss>×</button><button id="cancel">Cancel</button>');
    const trap = useFocusTrap(ref(dialog));
    trap.activate();
    expect(document.activeElement?.id).toBe("cancel");
    trap.deactivate();
  });

  it("honours data-autofocus and an explicit initial focus", () => {
    const dialog = layer('<input /><button id="ok" data-autofocus>OK</button>');
    const trap = useFocusTrap(ref(dialog));
    trap.activate();
    expect(document.activeElement?.id).toBe("ok");
    trap.deactivate();
    const other = useFocusTrap(ref(dialog), {
      initialFocus: () => dialog.querySelector("input"),
    });
    other.activate();
    expect(document.activeElement?.tagName).toBe("INPUT");
    other.deactivate();
  });

  it("focuses the layer itself when it holds no control", () => {
    const dialog = layer("<p>Nothing to do</p>");
    const trap = useFocusTrap(ref(dialog));
    trap.activate();
    expect(document.activeElement).toBe(dialog);
    expect(dialog.getAttribute("tabindex")).toBe("-1");
    trap.deactivate();
  });

  it("lets only the top layer trap and close on Escape", () => {
    const closeDialog = vi.fn();
    const closeSheet = vi.fn();
    const dialog = layer('<button id="d">Dialog</button>');
    const sheet = layer('<button id="s">Sheet</button>');
    const outer = useFocusTrap(ref(dialog), { onEscape: closeDialog });
    const inner = useFocusTrap(ref(sheet), { onEscape: closeSheet });
    outer.activate();
    inner.activate();
    expect(dialog.hasAttribute("inert")).toBe(true);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(closeSheet).toHaveBeenCalledOnce();
    expect(closeDialog).not.toHaveBeenCalled();
    inner.deactivate();
    expect(dialog.hasAttribute("inert")).toBe(false);
    expect(document.activeElement?.id).toBe("d");
    outer.deactivate();
  });

  it("brings stray focus back into the layer", () => {
    const page = layer('<button id="behind">Behind</button>');
    const dialog = layer('<button id="inside">Inside</button>');
    const trap = useFocusTrap(ref(dialog));
    trap.activate();
    page.removeAttribute("inert");
    page.querySelector<HTMLElement>("#behind")?.focus();
    expect(document.activeElement?.id).toBe("inside");
    trap.deactivate();
  });

  it("leaves elements that were already inert alone", () => {
    const already = layer("<p>Already inert</p>");
    already.setAttribute("inert", "");
    const dialog = layer("<button>OK</button>");
    const trap = useFocusTrap(ref(dialog));
    trap.activate();
    trap.deactivate();
    expect(already.hasAttribute("inert")).toBe(true);
  });
});
