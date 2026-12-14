import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { defineComponent, nextTick, ref } from "vue";

import { fakeMatchMedia, render } from "@tests/utils/render";

import Popover from "./Popover.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const Harness = defineComponent({
  components: { Popover },
  setup: () => ({ open: ref(false) }),
  template: `
    <div>
      <Popover v-model:open="open" title="Wall thickness">
        <template #trigger="{ props }"><button v-bind="props">Help</button></template>
        <p>Minimum 2.0 mm.</p>
        <a href="#rules">Design rules</a>
        <template #footer="{ close }"><button @click="close">Got it</button></template>
      </Popover>
      <button id="after">After</button>
      <p id="outside">Page</p>
    </div>`,
});

const tick = async () => {
  await nextTick();
  await nextTick();
};

describe("Popover (08.06)", () => {
  it("the trigger opens a non-modal dialog and moves focus into it", async () => {
    const wrapper = render(Harness);
    const trigger = wrapper.get("button");
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(trigger.attributes("aria-haspopup")).toBe("dialog");
    await trigger.trigger("click");
    await tick();
    const panel = document.querySelector<HTMLElement>(".popover");
    expect(panel?.getAttribute("role")).toBe("dialog");
    expect(panel?.hasAttribute("aria-modal")).toBe(false);
    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(trigger.attributes("aria-controls")).toBe(panel?.id);
    expect(document.activeElement?.textContent).toBe("Design rules");
    expect(await axe(panel as HTMLElement)).toHaveNoViolations();
    await trigger.trigger("click");
    await tick();
    expect(document.querySelector(".popover")).toBeNull();
  });

  it("Escape closes it and returns focus; a press outside closes it", async () => {
    const wrapper = render(Harness);
    const trigger = wrapper.get("button");
    await trigger.trigger("click");
    await tick();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    await tick();
    expect(document.querySelector(".popover")).toBeNull();
    expect(document.activeElement).toBe(trigger.element);
    await trigger.trigger("click");
    await tick();
    document.getElementById("outside")?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await tick();
    expect(document.querySelector(".popover")).toBeNull();
  });

  it("Tab past the end closes it and moves on; Shift+Tab before the start returns", async () => {
    const wrapper = render(Harness);
    const trigger = wrapper.get("button");
    await trigger.trigger("click");
    await tick();
    const panel = document.querySelector<HTMLElement>(".popover");
    const last = [...(panel?.querySelectorAll("button") ?? [])].at(-1);
    last?.focus();
    panel?.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    await tick();
    expect(document.querySelector(".popover")).toBeNull();
    expect(document.activeElement?.id).toBe("after");
    await trigger.trigger("click");
    await tick();
    document
      .querySelector(".popover")
      ?.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true }));
    await tick();
    expect(document.activeElement).toBe(trigger.element);
  });

  it("the footer's close and its action close it", async () => {
    const wrapper = render(Harness);
    await wrapper.get("button").trigger("click");
    await tick();
    document.querySelector<HTMLElement>(".popover-footer button")?.click();
    await tick();
    expect(document.querySelector(".popover")).toBeNull();
  });

  it("on phones it opens as a bottom sheet", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia(["(width < 40.0625em)"]).matchMedia);
    const wrapper = render(Harness);
    await wrapper.get("button").trigger("click");
    await tick();
    expect(document.querySelector(".popover")).toBeNull();
    const sheet = document.querySelector(".sheet");
    expect(sheet?.textContent).toContain("Wall thickness");
    expect(sheet?.textContent).toContain("Minimum 2.0 mm.");
  });
});
