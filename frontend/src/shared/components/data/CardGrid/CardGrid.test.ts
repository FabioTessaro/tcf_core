import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { resetAnnouncer } from "@shared/composables";
import { renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Card from "../Card/Card.vue";

import CardGrid from "./CardGrid.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
  resetAnnouncer();
  document.body.innerHTML = "";
});

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const polite = () => document.querySelector("[data-announcer=polite]")?.textContent;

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

  it("announces the count, and takes its texts as overrides (FE-I18N-005)", async () => {
    const chosen = ref<string[]>([]);
    const wrapper = renderTemplate(
      `<CardGrid v-model="chosen" label="Parts" select="checkbox" :texts="texts">
        <Card value="0420" title="Plenum, upper" />
        <Card value="0425" title="Runner, left" />
      </CardGrid>`,
      { CardGrid, Card },
      () => ({ chosen, texts: { "selection.cleared": "Nothing picked" } }),
    );
    await wrapper.findAll("input")[0]?.trigger("change");
    await frame();
    expect(polite()).toBe(tk("common.selection.count", { count: 1 }, 1));
    await wrapper.findAll("input")[0]?.trigger("change");
    await frame();
    expect(polite()).toBe("Nothing picked");
  });
});
