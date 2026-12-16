import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Avatar from "./Avatar.vue";

describe("Avatar (03.02)", () => {
  it("shows the initials of the first and last names, named by the full name", async () => {
    const wrapper = render(Avatar, { props: { name: "anna maria weber" } });
    expect(wrapper.get(".avatar-initials").attributes("data-initials")).toBe("AW");
    const tile = wrapper.get(".avatar-tile");
    expect(tile.attributes("role")).toBe("img");
    expect(tile.attributes("aria-label")).toBe("anna maria weber");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("shows one letter below 24 px", () => {
    const wrapper = render(Avatar, { props: { name: "Anna Weber", size: "xs" } });
    expect(wrapper.get(".avatar-initials").attributes("data-initials")).toBe("A");
  });

  it("is decorative next to a visible name", () => {
    const tile = render(Avatar, { props: { name: "Anna Weber", decorative: true } }).get(
      ".avatar-tile",
    );
    expect(tile.attributes("role")).toBeUndefined();
    expect(tile.attributes("aria-hidden")).toBe("true");
  });

  it("fades a photo in over the initials, and keeps them if it fails", async () => {
    const wrapper = render(Avatar, { props: { name: "Anna Weber", src: "/anna.jpg" } });
    const img = wrapper.get("img");
    expect(img.attributes("alt")).toBe("");
    expect(img.attributes("data-loaded")).toBeUndefined();
    await img.trigger("load");
    expect(wrapper.get("img").attributes("data-loaded")).toBe("true");
    await wrapper.setProps({ src: "/missing.jpg" });
    await wrapper.get("img").trigger("error");
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.get(".avatar-initials").attributes("data-initials")).toBe("AW");
  });

  it("shows an icon for teams and suppliers", () => {
    const wrapper = render(Avatar, { props: { name: "Machining", icon: "folder", size: "l" } });
    expect(wrapper.get(".ms").classes()).toContain("ms-folder");
    expect(wrapper.find(".avatar-initials").exists()).toBe(false);
  });

  it("announces presence as a word, not by colour alone", async () => {
    const wrapper = render(Avatar, { props: { name: "Anna Weber", presence: "busy" } });
    expect(wrapper.get(".avatar-presence").attributes("data-presence")).toBe("busy");
    expect(wrapper.get(".avatar-presence-label").text()).toBe(tk("common.avatar.presence.busy"));
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("takes a fill colour", () => {
    const tile = render(Avatar, { props: { name: "A B", color: "rebeccapurple" } }).get(
      ".avatar-tile",
    );
    expect(tile.attributes("style")).toContain("--avatar-fill: rebeccapurple");
  });
});
