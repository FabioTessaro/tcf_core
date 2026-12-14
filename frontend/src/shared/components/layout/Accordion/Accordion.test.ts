import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import AccordionItem from "../AccordionItem/AccordionItem.vue";

import Accordion from "./Accordion.vue";

enableAutoUnmount(afterEach);

const key = (target: Element, name: string) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

function sections(attrs = "", errors = ref(0)) {
  const open = ref<(string | number)[] | string | null>(["general"]);
  const wrapper = renderTemplate(
    `<Accordion v-model="open" ${attrs}>
      <AccordionItem value="general" title="General"><p>Plenum, upper</p></AccordionItem>
      <AccordionItem value="material" title="Material" icon="attach_file" meta="3" :errors="errors">
        <input aria-label="Finish" :aria-invalid="errors > 0" />
      </AccordionItem>
      <AccordionItem value="tolerances" title="Tolerances" disabled><p>±0.1</p></AccordionItem>
    </Accordion>`,
    { Accordion, AccordionItem },
    () => ({ open, errors }),
  );
  return { wrapper, open, errors };
}

describe("Accordion (06.01)", () => {
  it("headers are buttons in headings controlling labelled regions", async () => {
    const { wrapper } = sections();
    const header = wrapper.get("h3 button");
    expect(header.attributes("aria-expanded")).toBe("true");
    const panel = document.getElementById(header.attributes("aria-controls") ?? "");
    expect(panel?.getAttribute("role")).toBe("region");
    expect(panel?.getAttribute("aria-labelledby")).toBe(header.attributes("id"));
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("opening one never closes another (several open by default)", async () => {
    const { wrapper, open } = sections();
    await wrapper.findAll("button")[1]?.trigger("click");
    expect(open.value).toEqual(["general", "material"]);
    await wrapper.findAll("button")[0]?.trigger("click");
    expect(open.value).toEqual(["material"]);
    const closed = wrapper.findAll(".accordion-panel")[0];
    expect(closed?.attributes("inert")).toBeDefined();
  });

  it("single-open closes the others", async () => {
    const { wrapper, open } = sections(':multiple="false"');
    await wrapper.findAll("button")[1]?.trigger("click");
    expect(open.value).toBe("material");
  });

  it("↑ ↓ Home End move between enabled headers", () => {
    const { wrapper } = sections();
    const [first, second] = wrapper.findAll("button").map((b) => b.element as HTMLElement);
    first?.focus();
    key(first as HTMLElement, "ArrowDown");
    expect(document.activeElement).toBe(second);
    key(second as HTMLElement, "ArrowDown");
    expect(document.activeElement).toBe(first);
    key(first as HTMLElement, "End");
    expect(document.activeElement).toBe(second);
  });

  it("errors open the item and show a count", async () => {
    const { wrapper, open, errors } = sections();
    errors.value = 2;
    await nextTick();
    expect(open.value).toEqual(["general", "material"]);
    expect(wrapper.get(".accordion-errors").text()).toContain(
      tk("common.accordion.errors", { count: 2 }, 2),
    );
  });

  it("indicators: plus / minus swaps icons", () => {
    const { wrapper } = sections('indicator="plus"');
    const icons = wrapper
      .findAll(".accordion-indicator")
      .map((i) => i.classes().find((c) => c.startsWith("ms-")));
    expect(icons).toEqual(["ms-remove", "ms-add", "ms-add"]);
  });
});

describe("Accordion · radio (06.01.2)", () => {
  it("is a radiogroup; ↓ moves and chooses; one tab stop", async () => {
    const shipping = ref<string | null>("standard");
    const wrapper = renderTemplate(
      `<Accordion v-model="shipping" radio label="Shipping">
        <AccordionItem value="standard" title="Standard" description="3–5 working days" aside="€ 0" />
        <AccordionItem value="express" title="Express" description="Next working day" aside="€ 38">
          <input aria-label="Carrier account" />
        </AccordionItem>
      </Accordion>`,
      { Accordion, AccordionItem },
      () => ({ shipping }),
    );
    await nextTick();
    expect(wrapper.get(".accordion").attributes("role")).toBe("radiogroup");
    const [standard, express] = wrapper
      .findAll('[role="radio"]')
      .map((r) => r.element as HTMLElement);
    expect(standard?.getAttribute("aria-checked")).toBe("true");
    expect(standard?.tabIndex).toBe(0);
    expect(express?.tabIndex).toBe(-1);
    standard?.focus();
    key(standard as HTMLElement, "ArrowDown");
    await nextTick();
    await nextTick();
    expect(shipping.value).toBe("express");
    expect(express?.getAttribute("aria-checked")).toBe("true");
    expect(express?.tabIndex).toBe(0);
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });
});
