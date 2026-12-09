import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { render, renderTemplate } from "@tests/utils/render";

import { InputGroup } from "../InputGroup";
import { InputText } from "../InputText";

import InputGroupAddon from "./InputGroupAddon.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("InputGroupAddon (05.06)", () => {
  it("a text add-on holds its slot; an icon add-on its icon", () => {
    const text = render(InputGroupAddon, { slots: { default: "kg" } });
    expect(text.attributes("data-kind")).toBe("text");
    expect(text.text()).toBe("kg");
    expect(text.attributes("id")).toBeDefined();
    const icon = render(InputGroupAddon, { props: { kind: "icon", icon: "search" } });
    expect(icon.find(".ms-search").exists()).toBe(true);
    expect(icon.attributes("id")).toBeUndefined();
  });

  it("a checkbox add-on is a named checkbox emitting its state", async () => {
    const wrapper = render(InputGroupAddon, {
      props: { kind: "checkbox", label: "Override torque", modelValue: false },
    });
    const check = wrapper.get("input[type=checkbox]");
    expect(check.attributes("aria-label")).toBe("Override torque");
    await check.setValue(true);
    expect(wrapper.emitted("update:modelValue")).toEqual([[true]]);
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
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
