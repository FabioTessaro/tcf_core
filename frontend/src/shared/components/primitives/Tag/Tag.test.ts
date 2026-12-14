import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import { tagIcon } from "./tag-icon";
import Tag from "./Tag.vue";

describe("Tag (03.17)", () => {
  it("is plain, unfocusable text in its fill", async () => {
    const wrapper = render(Tag, { props: { label: "AlSi10Mg", fill: "accent" } });
    const tag = wrapper.get(".tag");
    expect(tag.text()).toBe("AlSi10Mg");
    expect(tag.attributes("data-fill")).toBe("accent");
    expect(tag.attributes("tabindex")).toBeUndefined();
    expect(wrapper.find("button").exists()).toBe(false);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("shows a decorative leading icon", () => {
    const wrapper = render(Tag, {
      props: { label: "Export control", fill: "danger", icon: "auto" },
    });
    const icon = wrapper.get(".ms");
    expect(icon.classes()).toContain("ms-error");
    expect(icon.attributes("aria-hidden")).toBe("true");
    expect(wrapper.get(".tag").element.firstElementChild).toBe(icon.element);
  });

  it("cut tags are contrast and never take an icon", () => {
    const wrapper = render(Tag, { props: { label: "Rev C", cut: true, icon: "info" } });
    expect(wrapper.get(".tag").attributes("data-fill")).toBe("contrast");
    expect(wrapper.get(".tag").attributes("data-cut")).toBe("true");
    expect(wrapper.find(".ms").exists()).toBe(false);
  });

  it("takes its text from the slot", () => {
    expect(
      render(Tag, { slots: { default: "ISO 9001" } })
        .get(".tag-label")
        .text(),
    ).toBe("ISO 9001");
  });
});

describe("tagIcon", () => {
  const base = { label: "Ti6Al4V", fill: "neutral" as const, cut: false };

  it("is none by default, the given name, or the severity's own", () => {
    expect(tagIcon(base)).toBeNull();
    expect(tagIcon({ ...base, icon: "folder" })).toBe("folder");
    expect(tagIcon({ ...base, fill: "success", icon: "auto" })).toBe("check_circle");
    expect(tagIcon({ ...base, fill: "warning", icon: "auto" })).toBe("warning");
    expect(tagIcon({ ...base, icon: "auto" })).toBeNull();
  });

  it("takes the first matching rule: a value, a list, a pattern or a test", () => {
    const rules = [
      { match: "AlSi10Mg", icon: "info" as const },
      { match: ["Ti6Al4V", "Inconel 718"], icon: "check" as const },
      { match: /^ISO/, icon: "check_circle" as const },
      { match: (label: string) => label.length > 20, icon: null },
      { match: () => true, icon: "folder" as const },
    ];
    expect(tagIcon({ ...base, label: "AlSi10Mg", rules })).toBe("info");
    expect(tagIcon({ ...base, label: "Inconel 718", rules })).toBe("check");
    expect(tagIcon({ ...base, label: "ISO 9001", rules })).toBe("check_circle");
    expect(tagIcon({ ...base, label: "A very long material name", rules })).toBeNull();
    expect(tagIcon({ ...base, label: "Steel", rules })).toBe("folder");
  });
});
