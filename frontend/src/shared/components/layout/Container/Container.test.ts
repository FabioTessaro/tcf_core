import { describe, expect, it } from "vitest";

import { render } from "@tests/utils/render";

import Container from "./Container.vue";

describe("Container (02.03)", () => {
  it("is L by default with top space, as a container-query box", () => {
    const wrapper = render(Container, { slots: { default: "Page" } });
    expect(wrapper.get(".page-container-body").attributes("data-size")).toBe("l");
    expect(wrapper.get(".page-container-body").attributes("data-flush-top")).toBeUndefined();
    expect(wrapper.text()).toBe("Page");
  });

  it("takes S, M or full width, and drops the top space", () => {
    const body = render(Container, { props: { size: "full", flushTop: true } }).get(
      ".page-container-body",
    );
    expect(body.attributes("data-size")).toBe("full");
    expect(body.attributes("data-flush-top")).toBe("true");
  });
});
