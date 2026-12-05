import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { resetAnnouncer } from "@shared/composables";
import { renderTemplate } from "@tests/utils/render";

import CardGrid from "../CardGrid/CardGrid.vue";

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

describe("CardGrid (06.02.2)", () => {
  function grid(select = "checkbox") {
    const chosen = ref<(string | number)[]>([]);
    const wrapper = renderTemplate(
      `<CardGrid v-model="chosen" label="Parts" select="${select}">
        <Card value="0420" title="Plenum, upper" media href="/a" />
        <Card value="0425" title="Runner, left" media href="/b" />
      </CardGrid>`,
      { CardGrid, Card },
      () => ({ chosen }),
    );
    return { wrapper, chosen };
  }

  it("selecting a card puts the grid in selection mode; Escape clears", async () => {
    const { wrapper, chosen } = grid();
    expect(wrapper.attributes("role")).toBe("group");
    await wrapper.findAll("input")[0]?.trigger("change");
    expect(chosen.value).toEqual(["0420"]);
    await nextTick();
    expect(wrapper.attributes("data-mode")).toBeDefined();
    expect(wrapper.findAll("[data-mode]").length).toBeGreaterThan(1);
    // In selection mode a click on the card selects instead of opening.
    const second = wrapper.findAll(".card")[1];
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    second?.get(".card-body, .card-main").element.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(chosen.value).toEqual(["0420", "0425"]);
    wrapper.element.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await nextTick();
    expect(chosen.value).toEqual([]);
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("a long-press starts selection mode", async () => {
    vi.useFakeTimers();
    const { wrapper, chosen } = grid();
    wrapper.findAll(".card")[1]?.element.dispatchEvent(
      Object.assign(new Event("pointerdown", { bubbles: true }), {
        pointerType: "touch",
        button: 0,
        clientX: 0,
        clientY: 0,
      }),
    );
    vi.advanceTimersByTime(500);
    expect(chosen.value).toEqual(["0425"]);
  });

  it("radio grids choose one", async () => {
    const { wrapper } = grid("radio");
    const radios = wrapper.findAll('input[type="radio"]');
    expect(radios).toHaveLength(2);
    expect(radios[0]?.attributes("name")).toBe(radios[1]?.attributes("name"));
  });
});
