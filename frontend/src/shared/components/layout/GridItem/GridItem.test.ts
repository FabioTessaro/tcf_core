import { describe, expect, it } from "vitest";
import { h } from "vue";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import { Grid } from "../Grid";
import GridItem from "./GridItem.vue";
import { resolveSpans } from "./spans";

describe("resolveSpans (02.04)", () => {
  it("fills missing breakpoints from the larger one, phones full width", () => {
    expect(resolveSpans(undefined)).toEqual({ desktop: 12, tablet: 8, phone: 4 });
    expect(resolveSpans(8)).toEqual({ desktop: 8, tablet: 8, phone: 4 });
    expect(resolveSpans(4)).toEqual({ desktop: 4, tablet: 4, phone: 4 });
    expect(resolveSpans({ desktop: 3, phone: 2 })).toEqual({ desktop: 3, tablet: 3, phone: 2 });
    expect(resolveSpans({ desktop: 4, tablet: 8 })).toEqual({ desktop: 4, tablet: 8, phone: 4 });
  });

  it("keeps spans within the columns", () => {
    expect(resolveSpans({ desktop: 20, tablet: 0, phone: 9 })).toEqual({
      desktop: 12,
      tablet: 1,
      phone: 4,
    });
  });
});

describe("GridItem (02.04)", () => {
  it("sets its spans per breakpoint, in DOM order", async () => {
    const wrapper = render(Grid, {
      slots: {
        default: () => [
          h(GridItem, { span: 8 }, () => "Content"),
          h(GridItem, { span: { desktop: 4, tablet: 8 } }, () => "Side"),
        ],
      },
    });
    const [content, side] = wrapper.findAll(".grid-item");
    expect(content?.attributes("style")).toContain("--span-desktop: 8");
    expect(side?.attributes("style")).toContain("--span-tablet: 8");
    expect(side?.attributes("style")).toContain("--span-phone: 4");
    expect(wrapper.text()).toBe("ContentSide");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
