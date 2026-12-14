import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import ScrollTop from "./ScrollTop.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

function scrollWindow(y: number): void {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  window.dispatchEvent(new Event("scroll"));
}

describe("ScrollTop (03.13)", () => {
  it("appears after two screens, leaves within one of the top", async () => {
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    scrollWindow(0);
    const wrapper = render(ScrollTop);
    expect(wrapper.find("button").exists()).toBe(false);
    scrollWindow(1700);
    await nextTick();
    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe(tk("common.scrollTop"));
    expect(button.attributes("data-severity")).toBe("contrast");
    expect(await axe(wrapper.element)).toHaveNoViolations();
    scrollWindow(1000);
    await nextTick();
    expect(wrapper.find("button").exists()).toBe(true);
    scrollWindow(700);
    await nextTick();
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("scrolls to the top and moves focus to the main heading", async () => {
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    const heading = document.createElement("h1");
    heading.textContent = "Parts";
    document.body.append(heading);
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    const wrapper = render(ScrollTop, { props: { clearance: "speed-dial" } });
    scrollWindow(2000);
    await nextTick();
    await wrapper.get("button").trigger("click");
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(document.activeElement).toBe(heading);
    expect(heading.getAttribute("tabindex")).toBe("-1");
    vi.unstubAllGlobals();
  });

  it("in a scroll area: small, outlined, returns the area", async () => {
    const area = document.createElement("div");
    area.innerHTML = "<h2>Lines</h2>";
    document.body.append(area);
    Object.defineProperty(area, "clientHeight", { value: 200, configurable: true });
    area.scrollTo = vi.fn();
    const wrapper = render(ScrollTop, { props: { target: area } });
    area.scrollTop = 500;
    area.dispatchEvent(new Event("scroll"));
    await nextTick();
    const button = wrapper.get("button");
    expect(button.attributes("data-size")).toBe("s");
    expect(button.attributes("data-fill")).toBe("outlined");
    await button.trigger("click");
    expect(area.scrollTo).toHaveBeenCalled();
    expect(document.activeElement?.textContent).toBe("Lines");
  });
});
