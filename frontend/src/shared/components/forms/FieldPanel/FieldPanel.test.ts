import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia, renderTemplate } from "@tests/utils/render";

import FieldPanel from "./FieldPanel.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

function field(extra = "") {
  const open = ref(true);
  const onDismiss = vi.fn();
  const anchor = ref<HTMLElement>();
  const wrapper = renderTemplate(
    `<div>
      <input ref="anchor" aria-label="Material" />
      <FieldPanel v-model:open="open" :anchor="anchor" title="Material" id="material-panel"
        ${extra} @dismiss="onDismiss">
        <ul role="listbox" aria-label="Materials"><li role="option" aria-selected="false">AlSi10Mg</li></ul>
      </FieldPanel>
      <p id="outside">Page</p>
    </div>`,
    { FieldPanel },
    () => ({ open, onDismiss, anchor }),
  );
  return { wrapper, open, onDismiss };
}

describe("FieldPanel (05.19, 05.20)", () => {
  it("drops from the field without taking focus; Escape in the field closes it", async () => {
    const { open, onDismiss } = field('role="dialog" label="Pick a material"');
    await tick();
    const panel = document.getElementById("material-panel");
    expect(panel?.classList).toContain("field-panel");
    expect(panel?.getAttribute("role")).toBe("dialog");
    expect(panel?.getAttribute("aria-label")).toBe("Pick a material");
    expect(panel?.contains(document.activeElement)).toBe(false);
    expect(await axe(panel as HTMLElement)).toHaveNoViolations();
    // The field keeps focus and Escape there closes its panel.
    const input = document.querySelector<HTMLInputElement>("input");
    input?.focus();
    input?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await tick();
    expect(onDismiss).toHaveBeenCalledWith("escape");
    expect(open.value).toBe(false);
  });

  it("a press outside closes it", async () => {
    const { open, onDismiss } = field();
    await tick();
    document
      .getElementById("outside")
      ?.dispatchEvent(new Event("pointerdown", { bubbles: true }) as PointerEvent);
    await tick();
    expect(onDismiss).toHaveBeenCalledWith("outside");
    expect(open.value).toBe(false);
  });

  it("on phones it is a bottom sheet titled by the field's label", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    field();
    await tick();
    const sheet = document.querySelector('[role="dialog"]');
    expect(sheet?.textContent).toContain("Material");
    expect(sheet?.querySelector(".field-panel-sheet")?.id).toBe("material-panel");
  });

  it("a suggestion list stays under the field on phones", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    field(':sheet="false"');
    await tick();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.getElementById("material-panel")?.classList).toContain("field-panel");
  });
});
