import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Chip from "./Chip.vue";

describe("Chip (03.05)", () => {
  it("a value chip is plain text with a 'Remove' button", async () => {
    const wrapper = render(Chip, { props: { label: "AlSi10Mg" } });
    const remove = wrapper.get("button");
    expect(wrapper.get(".chip").element.tagName).toBe("SPAN");
    expect(remove.attributes("aria-label")).toBe(tk("common.chip.remove", { label: "AlSi10Mg" }));
    expect(remove.attributes("data-dismiss")).toBeDefined();
    await remove.trigger("click");
    expect(wrapper.emitted("remove")).toHaveLength(1);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("a value chip can be fixed (no ×)", () => {
    expect(
      render(Chip, { props: { label: "Required", removable: false } })
        .find("button")
        .exists(),
    ).toBe(false);
  });

  it("a filter chip is a toggle button with a check when on", async () => {
    const wrapper = render(Chip, { props: { label: "Open", kind: "filter", selected: false } });
    const button = wrapper.get("button");
    expect(button.attributes("aria-pressed")).toBe("false");
    expect(wrapper.find(".ms-check").exists()).toBe(false);
    await button.trigger("click");
    expect(wrapper.emitted("update:selected")).toEqual([[true]]);
    await wrapper.setProps({ selected: true });
    expect(button.attributes("aria-pressed")).toBe("true");
    expect(wrapper.find(".ms-check").exists()).toBe(true);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("is reachable with Tab and does nothing when disabled", async () => {
    const filter = render(Chip, { props: { label: "Open", kind: "filter", disabled: true } });
    expect(filter.get("button").attributes("disabled")).toBeDefined();
    await filter.get("button").trigger("click");
    expect(filter.emitted("update:selected")).toBeUndefined();
    const value = render(Chip, { props: { label: "Ti", disabled: true } });
    expect(value.get(".chip").attributes("aria-disabled")).toBe("true");
    expect(value.get("button").attributes("disabled")).toBeDefined();
  });

  it("shows a leading icon", () => {
    expect(
      render(Chip, { props: { label: "Docs", icon: "folder" } })
        .find(".ms-folder")
        .exists(),
    ).toBe(true);
  });
});
