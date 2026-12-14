import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import AspectRatio from "./AspectRatio.vue";

describe("AspectRatio (02.01)", () => {
  it("reserves the frame and shows a skeleton until the image loads", async () => {
    const wrapper = render(AspectRatio, {
      props: { ratio: "4:3", src: "/part.jpg", alt: "Plenum, upper" },
    });
    expect(wrapper.get(".aspect-ratio").attributes("style")).toContain("aspect-ratio: 4 / 3");
    expect(wrapper.find(".skeleton-shape").exists()).toBe(true);
    const img = wrapper.get("img");
    expect(img.attributes("alt")).toBe("Plenum, upper");
    await img.trigger("load");
    expect(wrapper.find(".skeleton-shape").exists()).toBe(false);
    expect(wrapper.get("img").attributes("data-loaded")).toBe("true");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("letterboxes drawings, at the focus point, decoration with empty alt", () => {
    const wrapper = render(AspectRatio, {
      props: { fit: "contain", src: "/drawing.png", focus: "50% 20%" },
    });
    expect(wrapper.get(".aspect-ratio").attributes("data-fit")).toBe("contain");
    expect(wrapper.get(".aspect-ratio").attributes("style")).toContain("--focus: 50% 20%");
    expect(wrapper.get("img").attributes("alt")).toBe("");
  });

  it("frames any media from its slot", () => {
    const wrapper = render(AspectRatio, { slots: { default: "<video></video>" } });
    expect(wrapper.find("video").exists()).toBe(true);
    expect(wrapper.find(".skeleton-shape").exists()).toBe(false);
  });
});
