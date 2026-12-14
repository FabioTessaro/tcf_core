import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import { Form } from "../Form";
import { InputText } from "../InputText";
import { RadioGroup } from "../RadioGroup";

import FormField from "./FormField.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("FormField (05.01, FE-CLI-003)", () => {
  it("labels its control and describes it with the helper, then the error", async () => {
    const wrapper = renderTemplate(
      `
          <FormField label="Part number" helper="Format TCF-XXX-0000" required :error="error">
            <InputText v-model="value" />
          </FormField>`,
      { FormField, InputText },
      () => ({ value: ref(""), error: ref<string>() }),
    );
    const input = wrapper.get("input");
    const label = wrapper.get("label");
    expect(label.attributes("for")).toBe(input.attributes("id"));
    expect(label.text()).toContain("Part number");
    const helper = wrapper.get(".form-field-helper");
    expect(input.attributes("aria-describedby")).toBe(helper.attributes("id"));
    expect(input.attributes("aria-required")).toBe("true");
    expect(await axe(wrapper.element)).toHaveNoViolations();
    (wrapper.vm as unknown as { error: string }).error = "Use the format TCF-XXX-0000.";
    await nextTick();
    await nextTick();
    const error = wrapper.get(".form-field-error");
    expect(error.text()).toContain("Use the format");
    expect(input.attributes("aria-describedby")).toBe(error.attributes("id"));
    expect(input.attributes("aria-invalid")).toBe("true");
  });

  it("optional, hidden and float labels; an info button", async () => {
    const wrapper = renderTemplate(
      `
          <div>
            <FormField label="Notes" optional info="Seen by suppliers"><InputText /></FormField>
            <FormField label="Search" label-position="hidden"><InputText type="search" /></FormField>
            <FormField label="Mass" label-position="float"><InputText /></FormField>
          </div>`,
      { FormField, InputText },
    );
    expect(wrapper.text()).toContain(tk("common.form.optional"));
    expect(wrapper.get(".form-field-info").attributes("aria-label")).toBe(
      tk("common.form.info", { label: "Notes" }),
    );
    expect(wrapper.find("[data-hidden]").exists()).toBe(true);
    expect(wrapper.get(".field-box-label").text()).toBe("Mass");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("a group is a fieldset named by its legend", async () => {
    const wrapper = renderTemplate(
      `
          <FormField label="Shipping" group error="Choose a carrier">
            <RadioGroup v-model="value" :options="[{ value: 'air', label: 'Air' }, { value: 'sea', label: 'Sea' }]" />
          </FormField>`,
      { FormField, RadioGroup },
      () => ({ value: ref("air") }),
    );
    const fieldset = wrapper.get("fieldset");
    expect(fieldset.get("legend").text()).toContain("Shipping");
    expect(fieldset.attributes("aria-invalid")).toBe("true");
    expect(fieldset.attributes("aria-describedby")).toBe(
      wrapper.get(".form-field-error").attributes("id"),
    );
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("a Form shows the server's errors under their fields and in a focused summary", async () => {
    const submit = vi.fn();
    const wrapper = renderTemplate(
      `
          <TcfForm :errors="errors" @submit="submit">
            <FormField label="Supplier" name="supplier"><InputText /></FormField>
            <FormField label="Quantity" name="qty"><InputText /></FormField>
            <button type="submit">Save</button>
          </TcfForm>`,
      { TcfForm: Form, FormField, InputText },
      () => ({ errors: ref<Record<string, string>>({}), submit }),
    );
    await wrapper.get("form").trigger("submit");
    expect(submit).toHaveBeenCalledTimes(1);
    expect(wrapper.find(".form-summary").exists()).toBe(false);
    (wrapper.vm as unknown as { errors: Record<string, string> }).errors = {
      qty: "Enter at least 1.",
      unknown: "Ignored",
    };
    await nextTick();
    await nextTick();
    expect(wrapper.get(".form-field-error").text()).toContain("Enter at least 1.");
    const summary = wrapper.get(".form-summary");
    expect(summary.text()).toContain(tk("common.form.summary", { count: 1 }, 1));
    expect(summary.text()).toContain("Quantity");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("a notice from the control replaces the helper for a while", async () => {
    vi.useFakeTimers();
    const wrapper = renderTemplate(
      `
          <FormField label="Quantity" helper="Whole numbers">
            <InputText v-model="value" key-filter="integer" />
          </FormField>`,
      { FormField, InputText },
      () => ({ value: ref("") }),
    );
    const input = wrapper.get("input");
    input.element.value = "12ab";
    input.element.dispatchEvent(new InputEvent("input", { inputType: "insertFromPaste" }));
    await nextTick();
    expect(wrapper.get(".form-field-helper").text()).toBe(
      tk("common.form.keyFilter.removed", { count: 2 }, 2),
    );
    vi.advanceTimersByTime(5000);
    await nextTick();
    expect(wrapper.get(".form-field-helper").text()).toBe("Whole numbers");
  });
});
