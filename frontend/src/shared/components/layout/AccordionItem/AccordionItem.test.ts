import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { render, renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Accordion from "../Accordion/Accordion.vue";

import AccordionItem from "./AccordionItem.vue";

enableAutoUnmount(afterEach);
afterEach(() => vi.restoreAllMocks());

describe("AccordionItem (06.01)", () => {
  it("needs an Accordion around it", () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(() => render(AccordionItem, { props: { value: "a", title: "General" } })).toThrow(
      "AccordionItem must be inside an Accordion",
    );
  });

  it("a header with its meta and error count; errors open the item", async () => {
    const errors = ref(0);
    const open = ref<string[]>([]);
    const wrapper = renderTemplate(
      `<Accordion v-model="open">
        <AccordionItem value="material" title="Material" meta="3" :errors="errors">
          <p>AlSi10Mg</p>
        </AccordionItem>
      </Accordion>`,
      { Accordion, AccordionItem },
      () => ({ open, errors }),
    );
    const header = wrapper.get("h3 button");
    expect(header.attributes("aria-expanded")).toBe("false");
    expect(wrapper.get(".accordion-meta").text()).toBe("3");
    expect(wrapper.find(".accordion-errors").exists()).toBe(false);
    errors.value = 2;
    await nextTick();
    expect(wrapper.get(".accordion-sr").text()).toBe(
      tk("common.accordion.errors", { count: 2 }, 2),
    );
    expect(open.value).toEqual(["material"]);
    expect(header.attributes("aria-expanded")).toBe("true");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("in a radio accordion the header is a radio described by its second line", () => {
    const wrapper = renderTemplate(
      `<Accordion radio model-value="standard" label="Shipping">
        <AccordionItem value="standard" title="Standard" description="3–5 working days" aside="Free">
          <p>Tracked</p>
        </AccordionItem>
      </Accordion>`,
      { Accordion, AccordionItem },
    );
    const header = wrapper.get("[role=radio]");
    expect(header.attributes("aria-checked")).toBe("true");
    expect(wrapper.get(`#${header.attributes("aria-describedby")}`).text()).toBe(
      "3–5 working days",
    );
    expect(wrapper.get(".accordion-aside").text()).toBe("Free");
  });

  it("takes its texts as overrides (FE-I18N-005)", () => {
    const wrapper = renderTemplate(
      `<Accordion>
        <AccordionItem value="a" title="Material" :errors="1"
          :texts="{ 'accordion.errors': '{count} to fix' }" />
      </Accordion>`,
      { Accordion, AccordionItem },
    );
    expect(wrapper.get(".accordion-sr").text()).toBe("1 to fix");
  });
});
