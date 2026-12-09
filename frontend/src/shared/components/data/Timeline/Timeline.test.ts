import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Timeline from "./Timeline.vue";
import type { TimelineEvent } from "./Timeline.types";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const events: TimelineEvent[] = [
  { key: "a", title: "Rev A drafted", date: "12 Sep", state: "done", subtitle: "G. Verdi" },
  { key: "b", title: "Simulation passed", date: "28 Sep", state: "done" },
  { key: "c", title: "Rev C in review", date: "Today", state: "current" },
  { key: "d", title: "Release to suppliers", date: "2 Dec", state: "upcoming" },
];

describe("Timeline (10.07)", () => {
  it("an ordered list; each event says its state in words", async () => {
    const wrapper = render(Timeline, { props: { events, ariaLabel: "History" } });
    const items = wrapper.findAll("ol > li");
    expect(items).toHaveLength(4);
    expect(items.at(2)?.text()).toContain(
      `Rev C in review, ${tk("common.timeline.state.current")}`,
    );
    expect(items.at(0)?.attributes("data-line-done")).toBeDefined();
    expect(items.at(2)?.attributes("data-line-done")).toBeUndefined();
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("horizontal: the current step is aria-current=step", () => {
    const wrapper = render(Timeline, { props: { events, layout: "horizontal" } });
    expect(wrapper.findAll("li").at(2)?.attributes("aria-current")).toBe("step");
  });

  it("interactive: events are buttons that open their detail in place", async () => {
    const wrapper = render(Timeline, {
      props: { events, interactive: true },
      slots: { detail: `<template #detail="{ event }">Detail of {{ event.title }}</template>` },
    });
    const button = wrapper.findAll("button.timeline-toggle").at(2);
    expect(button?.attributes("aria-expanded")).toBe("false");
    await button?.trigger("click");
    expect(button?.attributes("aria-expanded")).toBe("true");
    expect(wrapper.get(".timeline-detail").text()).toBe("Detail of Rev C in review");
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([["c"]]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("folds the first events behind Show n earlier", async () => {
    const wrapper = render(Timeline, { props: { events, earlier: 2 } });
    expect(wrapper.findAll("li")).toHaveLength(2);
    await wrapper.get(".timeline-earlier").trigger("click");
    expect(wrapper.findAll("li")).toHaveLength(4);
  });
});
