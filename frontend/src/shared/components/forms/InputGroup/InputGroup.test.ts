import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { renderTemplate } from "@tests/utils/render";

import { FormField } from "../FormField";
import { InputGroupAddon } from "../InputGroupAddon";
import { InputText } from "../InputText";

import InputGroup from "./InputGroup.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("InputGroup and InputGroupAddon (05.06)", () => {
  it("add-ons describe the control; the field label still names it", async () => {
    const wrapper = renderTemplate(
      `
          <FormField label="Price">
            <InputGroup>
              <InputGroupAddon>€</InputGroupAddon>
              <InputText v-model="value" />
              <InputGroupAddon kind="icon" icon="search" />
            </InputGroup>
          </FormField>`,
      { FormField, InputGroup, InputGroupAddon, InputText },
      () => ({ value: ref("") }),
    );
    await nextTick();
    const input = wrapper.get("input");
    const addon = wrapper.get(".input-group-addon");
    expect(input.attributes("aria-describedby")).toContain(addon.attributes("id"));
    expect(wrapper.get(".input-group").attributes("data-fluid")).toBeUndefined();
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("a checkbox add-on turns the control on and focuses it", async () => {
    const wrapper = renderTemplate(
      `
          <InputGroup>
            <InputGroupAddon v-model="on" kind="checkbox" label="Use a discount" />
            <InputText v-model="value" aria-label="Discount" />
          </InputGroup>`,
      { InputGroup, InputGroupAddon, InputText },
      () => ({ on: ref(false), value: ref("") }),
    );
    await nextTick();
    const input = wrapper.get("input[type=text]");
    expect(input.attributes("disabled")).toBeDefined();
    const check = wrapper.get("input[type=checkbox]");
    expect(check.attributes("aria-controls")).toBe(input.attributes("id"));
    await check.setValue(true);
    await nextTick();
    await nextTick();
    expect(input.attributes("disabled")).toBeUndefined();
    expect(document.activeElement).toBe(input.element);
  });
});
