import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import { FormField } from "../FormField";
import { InputText } from "../InputText";

import Form from "./Form.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const mountForm = () =>
  renderTemplate(
    `
        <TcfForm :errors="errors" :message="message" fluid @submit="submitted++">
          <FormField label="Code" name="code"><InputText v-model="code" /></FormField>
          <FormField label="E-mail" name="email"><InputText v-model="email" /></FormField>
          <button type="submit">Save</button>
        </TcfForm>`,
    { TcfForm: Form, FormField, InputText },
    () => ({
      errors: ref<Record<string, string>>({}),
      message: ref<string>(),
      submitted: ref(0),
      code: ref(""),
      email: ref(""),
    }),
  );

describe("Form (FE-CLI-003)", () => {
  it("submits without native validation or navigation", async () => {
    const wrapper = mountForm();
    expect(wrapper.get("form").attributes("novalidate")).toBeDefined();
    await wrapper.get("form").trigger("submit");
    expect((wrapper.vm as unknown as { submitted: number }).submitted).toBe(1);
    expect(wrapper.find(".form-summary").exists()).toBe(false);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("the server's errors show on their fields and in a focused summary", async () => {
    const wrapper = mountForm();
    const vm = wrapper.vm as unknown as { errors: Record<string, string>; message?: string };
    vm.errors = { code: "Already used.", email: "Not an address." };
    await nextTick();
    await nextTick();
    const summary = wrapper.get(".form-summary");
    expect(summary.text()).toContain(tk("common.form.summary", { count: 2 }, 2));
    expect(summary.findAll("a, button").length).toBeGreaterThanOrEqual(2);
    expect(wrapper.findAll(".form-field-error").map((error) => error.text())).toEqual([
      expect.stringContaining("Already used."),
      expect.stringContaining("Not an address."),
    ]);
    expect(summary.element.contains(document.activeElement)).toBe(true);
    vm.errors = {};
    vm.message = "The server is busy.";
    await nextTick();
    expect(wrapper.get(".form-summary").text()).toContain("The server is busy.");
  });
});
