import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";

import { matchStatus } from "./status-rules";
import type { StatusRule } from "./StatusIndicator.types";
import StatusIndicator from "./StatusIndicator.vue";

const rules: StatusRule[] = [
  { when: "released", label: "Released", tone: "success" },
  { when: ["draft", "new"], label: "Draft", tone: "neutral", template: "dot" },
  { when: (_v, record) => record?.["blocked"] === true, label: "Blocked", tone: "danger" },
  { when: "review", label: "In review", tone: "info", template: "tag" },
  { when: "check", label: "Checked", template: "icon", icon: "check_circle", tone: "success" },
  { when: "otherwise", label: "Unknown", color: "rebeccapurple" },
];

afterEach(() => {
  resetAnnouncer();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("matchStatus (03.16)", () => {
  it("takes the first matching rule: a value, a list, a test, then otherwise", () => {
    expect(matchStatus(rules, "released")?.label).toBe("Released");
    expect(matchStatus(rules, "new")?.label).toBe("Draft");
    expect(matchStatus(rules, "released", { blocked: true })?.label).toBe("Released");
    expect(matchStatus(rules, "x", { blocked: true })?.label).toBe("Blocked");
    expect(matchStatus(rules, "x")?.label).toBe("Unknown");
    expect(matchStatus(rules.slice(0, 1), "x")).toBeUndefined();
  });
});

describe("StatusIndicator (03.16)", () => {
  it("shows the label beside a hidden 10° bar by default", async () => {
    const wrapper = render(StatusIndicator, { props: { value: "released", rules } });
    expect(wrapper.get(".status-label").text()).toBe("Released");
    expect(wrapper.get(".status-item").attributes("data-template")).toBe("bar");
    expect(wrapper.get(".status-mark").attributes("aria-hidden")).toBe("true");
    expect(wrapper.get(".status").attributes("style")).toContain("var(--color-success)");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("uses each rule's template: dot, icon, tag", () => {
    expect(
      render(StatusIndicator, { props: { value: "draft", rules } })
        .get(".status-item")
        .attributes("data-template"),
    ).toBe("dot");
    const icon = render(StatusIndicator, { props: { value: "check", rules } });
    expect(icon.find(".ms-check_circle").exists()).toBe(true);
    expect(icon.find(".status-mark").exists()).toBe(false);
    const tag = render(StatusIndicator, { props: { value: "review", rules } });
    expect(tag.get(".tag").attributes("data-fill")).toBe("accent");
    expect(tag.get(".tag").text()).toBe("In review");
  });

  it("applies a custom colour, tinting a tag", () => {
    const wrapper = render(StatusIndicator, { props: { value: "x", rules, template: "tag" } });
    const style = wrapper.get(".tag").attributes("style");
    expect(style).toContain("--tag-ink: rebeccapurple");
    expect(style).toContain("color-mix(in srgb, rebeccapurple 16%, transparent)");
  });

  it("renders a custom template with the label and colour", () => {
    const Custom = defineComponent({
      props: {
        label: { type: String, default: "" },
        color: { type: String, default: "" },
        tone: { type: String, default: "" },
      },
      setup: (props) => () => h("em", { class: "custom" }, `${props.label}|${props.tone}`),
    });
    const wrapper = render(StatusIndicator, {
      props: {
        value: "released",
        rules: [{ when: "released", label: "Released", tone: "success", template: Custom }],
      },
    });
    expect(wrapper.get(".custom").text()).toBe("Released|success");
  });

  it("falls back to the value as a neutral label without a matching rule", () => {
    const wrapper = render(StatusIndicator, {
      props: { value: "archived", rules: rules.slice(0, 1) },
    });
    expect(wrapper.get(".status-label").text()).toBe("archived");
  });

  it("announces changes politely when asked", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => setTimeout(fn, 0));
    const wrapper = render(StatusIndicator, { props: { value: "draft", rules, announce: true } });
    await wrapper.setProps({ value: "released" });
    vi.runAllTimers();
    expect(document.querySelector('[data-announcer="polite"]')?.textContent).toBe("Released");
  });
});
