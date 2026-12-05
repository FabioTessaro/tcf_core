import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { renderTemplate } from "@tests/utils/render";

import NavDrawer from "./NavDrawer.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

function mount(initialFocus: "close" | "first" = "close") {
  const open = ref(false);
  const wrapper = renderTemplate(
    `<div>
      <button id="opener" @click="open = true">Menu</button>
      <NavDrawer v-model:open="open" label="Navigation" initial-focus="${initialFocus}">
        <a href="/parts">Parts</a>
        <a href="/orders">Orders</a>
      </NavDrawer>
    </div>`,
    { NavDrawer },
    () => ({ open }),
  );
  return { wrapper, open };
}

describe("NavDrawer (07.06.2)", () => {
  it("is a labelled modal dialog with focus on its close button", async () => {
    const { open } = mount();
    open.value = true;
    await tick();
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    expect(dialog?.getAttribute("aria-label")).toBe("Navigation");
    expect(document.activeElement?.hasAttribute("data-dismiss")).toBe(true);
    expect(await axe(dialog as HTMLElement)).toHaveNoViolations();
  });

  it("can start on the first item", async () => {
    const { open } = mount("first");
    open.value = true;
    await tick();
    expect(document.activeElement?.textContent).toBe("Parts");
  });

  it("Escape, the close button and the scrim close it", async () => {
    const { open } = mount();
    open.value = true;
    await tick();
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await tick();
    expect(open.value).toBe(false);
    open.value = true;
    await tick();
    document.querySelector<HTMLElement>("[data-dismiss]")?.click();
    await tick();
    expect(open.value).toBe(false);
    open.value = true;
    await tick();
    document.querySelector<HTMLElement>(".nav-drawer-scrim")?.click();
    await tick();
    expect(open.value).toBe(false);
  });

  it("a swipe back towards the edge closes it", async () => {
    const { open } = mount();
    open.value = true;
    await tick();
    const panel = document.querySelector<HTMLElement>(".nav-drawer");
    Object.defineProperty(panel, "offsetWidth", { value: 300 });
    const pointer = (type: string, clientX: number) =>
      panel?.dispatchEvent(
        Object.assign(new Event(type, { bubbles: true }), { pointerType: "touch", clientX }),
      );
    pointer("pointerdown", 250);
    pointer("pointermove", 100);
    await nextTick();
    expect(panel?.hasAttribute("data-dragging")).toBe(true);
    pointer("pointerup", 100);
    await tick();
    expect(open.value).toBe(false);
  });
});
