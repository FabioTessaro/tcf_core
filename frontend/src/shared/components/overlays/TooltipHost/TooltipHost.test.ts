import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import { resetTooltip, tooltipState } from "@shared/directives";
import { render } from "@tests/utils/render";

import TooltipHost from "./TooltipHost.vue";

afterEach(() => {
  resetTooltip();
  document.body.innerHTML = "";
});

describe("TooltipHost (08.07)", () => {
  it("draws the tooltip v-tooltip shows, hidden from screen readers, with its shortcut", async () => {
    render(TooltipHost);
    const target = document.createElement("button");
    document.body.append(target);
    Object.assign(tooltipState, {
      target,
      options: { text: "Save", shortcut: ["mod", "S"] },
      touch: false,
    });
    await nextTick();
    const bubble = document.querySelector<HTMLElement>(".tooltip");
    expect(bubble?.textContent).toContain("Save");
    expect(bubble?.getAttribute("aria-hidden")).toBe("true");
    expect(bubble?.querySelector(".key")).not.toBeNull();
    // On touch the shortcut is hidden.
    tooltipState.touch = true;
    await nextTick();
    expect(document.querySelector(".tooltip .key")).toBeNull();
    resetTooltip();
    await nextTick();
    expect(document.querySelector(".tooltip")).toBeNull();
  });

  it("renders inside the target's layer", async () => {
    render(TooltipHost);
    const layer = document.createElement("div");
    layer.dataset.layer = "";
    const target = document.createElement("button");
    layer.append(target);
    document.body.append(layer);
    Object.assign(tooltipState, { target, options: { text: "Close" }, touch: false });
    await nextTick();
    expect(layer.querySelector(".tooltip")).not.toBeNull();
  });
});
