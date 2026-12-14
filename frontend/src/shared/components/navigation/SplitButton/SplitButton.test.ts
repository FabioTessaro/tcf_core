import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import SplitButton from "./SplitButton.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const items = [
  { label: "Release with note…" },
  { label: "Schedule release" },
  { kind: "separator" as const },
  { label: "Withdraw", danger: true },
];

describe("SplitButton (04.03)", () => {
  it("two buttons: the main runs, the toggle opens the alternatives", async () => {
    const wrapper = render(SplitButton, {
      props: { label: "Release", items, severity: "primary", fill: "solid" },
    });
    const [main, toggle] = wrapper.findAll("button");
    expect(main?.attributes("data-cut")).toBeUndefined();
    await main?.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
    expect(toggle?.attributes("aria-haspopup")).toBe("menu");
    expect(toggle?.attributes("aria-label")).toBe(
      tk("common.menu.moreLabel", { label: "Release" }),
    );
    expect(toggle?.attributes("aria-expanded")).toBe("false");
    toggle?.element.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
    );
    await tick();
    expect(toggle?.attributes("aria-expanded")).toBe("true");
    expect(document.activeElement?.textContent?.trim()).toBe("Release with note…");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    await tick();
    expect(wrapper.emitted("select")?.[0]?.[0]).toMatchObject({ label: "Release with note…" });
    expect(document.activeElement).toBe(toggle?.element);
  });

  it("halves disable separately; loading blocks both", async () => {
    const wrapper = render(SplitButton, { props: { label: "Release", items, mainDisabled: true } });
    let [main, toggle] = wrapper.findAll("button");
    expect(main?.attributes("disabled")).toBeDefined();
    expect(toggle?.attributes("disabled")).toBeUndefined();
    await wrapper.setProps({ mainDisabled: false, loading: true });
    [main, toggle] = wrapper.findAll("button");
    expect(main?.attributes("aria-busy")).toBe("true");
    expect(toggle?.attributes("disabled")).toBeDefined();
  });

  it("slanted puts the cut on the toggle of a primary button", () => {
    const wrapper = render(SplitButton, {
      props: { label: "Release", items, severity: "primary", fill: "outlined", slanted: true },
    });
    const [main, toggle] = wrapper.findAll("button");
    expect(main?.attributes("data-cut")).toBeUndefined();
    expect(toggle?.attributes("data-cut")).toBeDefined();
  });
});
