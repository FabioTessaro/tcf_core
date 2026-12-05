import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { ref } from "vue";

import { renderInField } from "@tests/utils/field";
import { render, renderTemplate } from "@tests/utils/render";

import { RadioButton } from "../RadioButton";

import RadioGroup from "./RadioGroup.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const options = [
  { value: "low", label: "Low" },
  { value: "high", label: "High", description: "Paged at once" },
  { value: "none", label: "None", disabled: true },
];

describe("RadioGroup and RadioButton (05.15)", () => {
  it("is a radiogroup of native radios sharing a name", async () => {
    const wrapper = renderInField(RadioGroup, "low", ':options="options"', "Priority", { options });
    const group = wrapper.get("[role=radiogroup]");
    expect(group.attributes("aria-labelledby")).toBeDefined();
    const radios = wrapper.findAll("input[type=radio]");
    expect(radios).toHaveLength(3);
    expect(new Set(radios.map((radio) => radio.attributes("name"))).size).toBe(1);
    expect(radios.at(2)?.attributes("disabled")).toBeDefined();
    await radios.at(1)?.setValue(true);
    expect(wrapper.value).toBe("high");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("takes RadioButtons in its slot; read-only undoes the click", async () => {
    const wrapper = renderTemplate(
      `
          <RadioGroup v-model="value" aria-label="Pick" :readonly="readonly" cards orientation="horizontal">
            <RadioButton value="a" label="A" icon="check" />
            <RadioButton value="b" label="B" description="Second" />
          </RadioGroup>`,
      { RadioGroup, RadioButton },
      () => ({ value: ref("a"), readonly: ref(false) }),
    );
    const vm = wrapper.vm as unknown as { value: string; readonly: boolean };
    await wrapper.findAll("input").at(1)?.setValue(true);
    expect(vm.value).toBe("b");
    vm.readonly = true;
    await wrapper.vm.$nextTick();
    const click = new MouseEvent("click", { cancelable: true });
    wrapper.findAll("input").at(0)?.element.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(wrapper.find(".radio-icon").exists()).toBe(true);
  });

  it("a lone RadioButton emits its own value", async () => {
    const wrapper = render(RadioButton, { props: { value: 3, label: "Three", modelValue: null } });
    await wrapper.get("input").setValue(true);
    expect(wrapper.emitted("update:modelValue")).toEqual([[3]]);
  });
});
