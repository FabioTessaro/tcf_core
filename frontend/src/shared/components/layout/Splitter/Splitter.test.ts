import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { phoneQuery } from "@shared/constants";
import { resetPreferences } from "@shared/composables";
import { fakeMatchMedia, renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Splitter from "./Splitter.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  resetPreferences();
  localStorage.clear();
  document.body.innerHTML = "";
});

const panes = [
  { key: "list", label: "Parts", size: 40 },
  { key: "detail", label: "Detail", min: 300 },
];

function mount(extra = "") {
  const wrapper = renderTemplate(
    `<Splitter :panes="panes" ${extra}>
      <template #list><p>TCF-INL-0420</p></template>
      <template #detail><p>Plenum, upper</p></template>
    </Splitter>`,
    { Splitter },
    () => ({ panes }),
  );
  const root = wrapper.get(".splitter").element as HTMLElement;
  // 1000 px of panes + a 9 px gutter.
  Object.defineProperty(root, "clientWidth", { configurable: true, value: 1009 });
  return { wrapper, gutter: wrapper.get('[role="separator"]') };
}

const key = (target: Element, name: string, shiftKey = false) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, shiftKey, bubbles: true, cancelable: true }),
  );

describe("Splitter (06.07)", () => {
  it("the gutter is a focusable separator with values in %", async () => {
    const { wrapper, gutter } = mount();
    await nextTick();
    expect(gutter.attributes("aria-orientation")).toBe("vertical");
    expect(gutter.attributes("aria-valuenow")).toBe("40");
    expect(gutter.attributes("tabindex")).toBe("0");
    expect(document.getElementById(gutter.attributes("aria-controls") ?? "")?.textContent).toBe(
      "TCF-INL-0420",
    );
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("arrows move 16 px (Shift 64); Home and End stop at the limits", async () => {
    const { gutter } = mount();
    key(gutter.element, "ArrowRight");
    await nextTick();
    expect(Number(gutter.attributes("aria-valuenow"))).toBeCloseTo(42, 0);
    key(gutter.element, "ArrowLeft", true);
    await nextTick();
    expect(Number(gutter.attributes("aria-valuenow"))).toBeCloseTo(35, 0);
    key(gutter.element, "Home");
    await nextTick();
    expect(gutter.attributes("aria-valuenow")).toBe("24");
    key(gutter.element, "End");
    await nextTick();
    // Detail keeps its 300 minimum.
    expect(gutter.attributes("aria-valuenow")).toBe("70");
  });

  it("Enter collapses and restores; double-click resets", async () => {
    const { wrapper, gutter } = mount();
    key(gutter.element, "Enter");
    await nextTick();
    expect(gutter.attributes("aria-valuenow")).toBe("0");
    expect(wrapper.find("[data-collapsed]").exists()).toBe(true);
    expect(wrapper.find(".splitter-restore").exists()).toBe(true);
    await wrapper.get(".splitter-restore").trigger("click");
    expect(gutter.attributes("aria-valuenow")).toBe("40");
    key(gutter.element, "End");
    await gutter.trigger("dblclick");
    expect(gutter.attributes("aria-valuenow")).toBe("40");
  });

  it("dragging follows the pointer; 48 px past the minimum collapses", async () => {
    const { wrapper, gutter } = mount();
    const pointer = (type: string, x: number) =>
      gutter.element.dispatchEvent(
        Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
          clientX: x,
          clientY: 0,
          button: 0,
          pointerId: 1,
        }),
      );
    pointer("pointerdown", 400);
    pointer("pointermove", 500);
    await nextTick();
    expect(gutter.attributes("aria-valuenow")).toBe("50");
    expect(wrapper.find(".splitter-tip").text()).toBe(
      tk("common.splitter.size", { label: "Parts", percent: 50 }),
    );
    pointer("pointermove", 100);
    await nextTick();
    expect(gutter.attributes("data-snap")).toBeDefined();
    pointer("pointerup", 100);
    await nextTick();
    expect(gutter.attributes("aria-valuenow")).toBe("0");
    await wrapper.get(".splitter-restore").trigger("click");
    expect(gutter.attributes("aria-valuenow")).toBe("40");
  });

  it("remembers the sizes", async () => {
    const { gutter } = mount('persist="tcf_core.tests.parts"');
    key(gutter.element, "End");
    await nextTick();
    expect(
      JSON.parse(localStorage.getItem("portal:pref:tcf_core.tests.parts.sizes") ?? "[]")[0],
    ).toBe(70);
  });

  it("phones: no splitter; panes stack", () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const wrapper = renderTemplate(
      `<Splitter :panes="panes"><template #list>A</template><template #detail>B</template></Splitter>`,
      { Splitter },
      () => ({ panes }),
    );
    expect(wrapper.find('[role="separator"]').exists()).toBe(false);
    expect(wrapper.findAll("section").map((s) => s.attributes("aria-label"))).toEqual([
      "Parts",
      "Detail",
    ]);
  });
});
