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

describe("InputGroup (05.06)", () => {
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
});
