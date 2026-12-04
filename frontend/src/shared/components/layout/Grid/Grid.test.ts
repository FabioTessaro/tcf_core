import { describe, expect, it } from "vitest";

import { render } from "@tests/utils/render";

import Grid from "./Grid.vue";

describe("Grid (02.04)", () => {
  it("is a column grid, or an auto-fit grid of tiles", () => {
    expect(render(Grid).get(".grid").attributes("data-auto-fit")).toBeUndefined();
    const tiles = render(Grid, { props: { autoFit: true, as: "ul" } }).get("ul");
    expect(tiles.attributes("data-auto-fit")).toBe("true");
  });
});
