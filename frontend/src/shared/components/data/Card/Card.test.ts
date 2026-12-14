import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ref } from "vue";

import { resetAnnouncer } from "@shared/composables";
import { renderTemplate } from "@tests/utils/render";

import Card from "./Card.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
  resetAnnouncer();
  document.body.innerHTML = "";
});

describe("Card (06.02)", () => {
  it("an article labelled by its heading; a clickable card is one link", async () => {
    const linked = renderTemplate(`<Card title="Throttle body" href="/parts/0431" />`, { Card });
    const links = linked.findAll("a");
    expect(links).toHaveLength(1);
    expect(links[0]?.text()).toBe("Throttle body");
    expect(linked.get("article").attributes("aria-labelledby")).toBe(
      linked.get("h3").attributes("id"),
    );
    expect(await axe(linked.element as HTMLElement)).toHaveNoViolations();
  });

  it("a stat card shows its value and change", () => {
    const wrapper = renderTemplate(
      `<Card :stat="{ label: 'Open revisions', value: 128, change: '12 this week', trend: 'down' }" />`,
      { Card },
    );
    expect(wrapper.get(".card").attributes("data-variant")).toBe("stat");
    expect(wrapper.text()).toContain("128");
    expect(wrapper.get(".card-stat-change").attributes("data-trend")).toBe("down");
  });

  it("selectable on its own: a checkbox labelled by the title", async () => {
    const selected = ref(false);
    const wrapper = renderTemplate(
      `<Card v-model:selected="selected" title="Runner, left" select="checkbox" />`,
      { Card },
      () => ({ selected }),
    );
    const box = wrapper.get("input");
    expect(box.attributes("aria-labelledby")).toBe(wrapper.get("h3").attributes("id"));
    await box.trigger("change");
    expect(selected.value).toBe(true);
    expect(wrapper.get(".card").attributes("data-selected")).toBeDefined();
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });
});
